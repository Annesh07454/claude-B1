
/**
 * Rate Limiter for API requests and token usage.
 * Tracks requests and tokens in a sliding 60-second window.
 */

export interface RateLimiterConfig {
  maxRequestsPerMinute: number;
  maxTokensPerMinute: number;
  maxConcurrent: number;
}

export const DEFAULT_RATE_LIMITS: RateLimiterConfig = {
  maxRequestsPerMinute: 50,
  maxTokensPerMinute: 100000,
  maxConcurrent: 5
};

interface RequestRecord {
  timestamp: number;
  tokens: number;
}

export interface RateLimitLease {
  record: RequestRecord;
}

export class RateLimiter {
  private config: RateLimiterConfig;
  private requestHistory: RequestRecord[] = [];
  private activeRequests = 0;

  constructor(config: Partial<RateLimiterConfig> = {}) {
    this.config = { ...DEFAULT_RATE_LIMITS, ...config };

    if (
      !Number.isInteger(this.config.maxRequestsPerMinute) ||
      this.config.maxRequestsPerMinute <= 0 ||
      !Number.isFinite(this.config.maxTokensPerMinute) ||
      this.config.maxTokensPerMinute <= 0 ||
      !Number.isInteger(this.config.maxConcurrent) ||
      this.config.maxConcurrent <= 0
    ) {
      throw new Error('Rate limiter configuration values must be positive.');
    }
  }

  /**
   * Acquire permission to make a request.
   * Returns a lease so the correct request can be released.
   */
  async acquire(estimatedTokens: number = 1000): Promise<RateLimitLease> {
    if (!Number.isFinite(estimatedTokens) || estimatedTokens < 0) {
      throw new Error('estimatedTokens must be a non-negative number.');
    }

    if (estimatedTokens > this.config.maxTokensPerMinute) {
      throw new Error('Request exceeds the maximum tokens-per-minute limit.');
    }

    while (!this.canProceed(estimatedTokens)) {
      this.pruneOldRecords();

      const oldestTimestamp = this.requestHistory[0]?.timestamp;
      const rateLimitWait = oldestTimestamp === undefined
        ? 100
        : Math.max(100, oldestTimestamp + 60000 - Date.now() + 100);

      // Also wait when all concurrent slots are occupied.
      await new Promise<void>(resolve =>
        setTimeout(resolve, Math.min(rateLimitWait, 1000))
      );
    }

    // No await between checking and reserving the slot.
    this.activeRequests++;

    const record: RequestRecord = {
      timestamp: Date.now(),
      tokens: estimatedTokens
    };

    this.requestHistory.push(record);

    return { record };
  }

  /**
   * Release the exact request associated with the lease.
   */
  release(lease: RateLimitLease, actualTokens?: number): void {
    const index = this.requestHistory.indexOf(lease.record);

    if (index === -1) {
      return;
    }

    if (actualTokens !== undefined) {
      if (!Number.isFinite(actualTokens) || actualTokens < 0) {
        throw new Error('actualTokens must be a non-negative number.');
      }

      lease.record.tokens = actualTokens;
    }

    this.activeRequests = Math.max(0, this.activeRequests - 1);
  }

  /**
   * Get current rate-limit status.
   */
  getStatus(): {
    activeRequests: number;
    requestsInWindow: number;
    tokensInWindow: number;
    availableRequests: number;
    availableTokens: number;
  } {
    this.pruneOldRecords();

    const requestsInWindow = this.requestHistory.length;
    const tokensInWindow = this.requestHistory.reduce(
      (sum, record) => sum + record.tokens,
      0
    );

    return {
      activeRequests: this.activeRequests,
      requestsInWindow,
      tokensInWindow,
      availableRequests: Math.max(
        0,
        this.config.maxRequestsPerMinute - requestsInWindow
      ),
      availableTokens: Math.max(
        0,
        this.config.maxTokensPerMinute - tokensInWindow
      )
    };
  }

  /**
   * Check whether a request can proceed immediately.
   */
  canProceed(estimatedTokens: number = 1000): boolean {
    this.pruneOldRecords();

    if (
      !Number.isFinite(estimatedTokens) ||
      estimatedTokens < 0 ||
      estimatedTokens > this.config.maxTokensPerMinute
    ) {
      return false;
    }

    if (this.activeRequests >= this.config.maxConcurrent) {
      return false;
    }

    const requestsInWindow = this.requestHistory.length;
    const tokensInWindow = this.requestHistory.reduce(
      (sum, record) => sum + record.tokens,
      0
    );

    return (
      requestsInWindow < this.config.maxRequestsPerMinute &&
      tokensInWindow + estimatedTokens <= this.config.maxTokensPerMinute
    );
  }

  /**
   * Remove request records older than 60 seconds.
   */
  private pruneOldRecords(): void {
    const cutoff = Date.now() - 60000;

    this.requestHistory = this.requestHistory.filter(
      record => record.timestamp > cutoff
    );
  }
}

/**
 * Execute an operation with rate limiting.
 */
export async function withRateLimit<T>(
  rateLimiter: RateLimiter,
  fn: () => Promise<T>,
  estimatedTokens: number = 1000
): Promise<T> {
  const lease = await rateLimiter.acquire(estimatedTokens);

  try {
    return await fn();
  } finally {
    rateLimiter.release(lease);
  }
}

/**
 * Global rate limiter instance.
 */
export const globalRateLimiter = new RateLimiter();

