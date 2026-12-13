
import { describe, it, expect, vi } from 'vitest';

import {
  RateLimiter,
  withRateLimit
} from '../src/utils/rate-limiter';

import {
  withRetry,
  withTimeout,
  ReviewError,
  ErrorCodes
} from '../src/utils/error-handler';

describe('RateLimiter', () => {
  it('should allow requests within configured limits', async () => {
    const limiter = new RateLimiter({
      maxRequestsPerMinute: 5,
      maxTokensPerMinute: 5000,
      maxConcurrent: 2
    });

    expect(limiter.canProceed(1000)).toBe(true);

    const lease = await limiter.acquire(1000);

    expect(limiter.getStatus().requestsInWindow).toBe(1);

    limiter.release(lease);
  });

  it('should block requests when request limit is reached', async () => {
    const limiter = new RateLimiter({
      maxRequestsPerMinute: 1,
      maxTokensPerMinute: 5000,
      maxConcurrent: 2
    });

    const lease = await limiter.acquire(1000);

    expect(limiter.canProceed(1000)).toBe(false);

    limiter.release(lease);
  });

  it('should block requests exceeding token limit', async () => {
    const limiter = new RateLimiter({
      maxRequestsPerMinute: 5,
      maxTokensPerMinute: 1000,
      maxConcurrent: 2
    });

    expect(limiter.canProceed(1500)).toBe(false);

    await expect(limiter.acquire(1500)).rejects.toThrow(
      'Request exceeds the maximum tokens-per-minute limit.'
    );
  });

  it('should enforce concurrent request limits', async () => {
    const limiter = new RateLimiter({
      maxRequestsPerMinute: 5,
      maxTokensPerMinute: 5000,
      maxConcurrent: 1
    });

    const lease = await limiter.acquire(1000);

    expect(limiter.canProceed(1000)).toBe(false);

    limiter.release(lease);

    expect(limiter.canProceed(1000)).toBe(true);
  });

  it('should remove expired records from the sliding window', async () => {
    vi.useFakeTimers();

    try {
      const limiter = new RateLimiter({
        maxRequestsPerMinute: 2,
        maxTokensPerMinute: 5000,
        maxConcurrent: 2
      });

      const lease = await limiter.acquire(1000);

      expect(limiter.getStatus().requestsInWindow).toBe(1);

      limiter.release(lease);

      await vi.advanceTimersByTimeAsync(61000);

      expect(limiter.getStatus().requestsInWindow).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('should release requests after successful execution', async () => {
    const limiter = new RateLimiter();

    const result = await withRateLimit(
      limiter,
      async () => 'success',
      100
    );

    expect(result).toBe('success');
    expect(limiter.getStatus().activeRequests).toBe(0);
  });

  it('should release requests when execution fails', async () => {
    const limiter = new RateLimiter();

    await expect(
      withRateLimit(limiter, async () => {
        throw new Error('Test failure');
      })
    ).rejects.toThrow('Test failure');

    expect(limiter.getStatus().activeRequests).toBe(0);
  });
});

describe('Error Handler', () => {
  it('should retry a failed operation and eventually succeed', async () => {
    let attempts = 0;

    const result = await withRetry(async () => {
      attempts++;

      if (attempts < 3) {
        throw new Error('Temporary failure');
      }

      return 'success';
    }, 3, 0);

    expect(result).toBe('success');
    expect(attempts).toBe(3);
  });

  it('should throw ReviewError after retries are exhausted', async () => {
    await expect(
      withRetry(async () => {
        throw new Error('Permanent failure');
      }, 2, 0)
    ).rejects.toMatchObject({
      code: ErrorCodes.RETRY_EXHAUSTED
    });
  });

  it('should complete an operation within timeout', async () => {
    const result = await withTimeout(
      async () => 'completed',
      1000
    );

    expect(result).toBe('completed');
  });

  it('should reject when operation exceeds timeout', async () => {
    await expect(
      withTimeout(
        () => new Promise(resolve => setTimeout(resolve, 100)),
        10
      )
    ).rejects.toBeInstanceOf(ReviewError);
  });
});

