
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CodeReviewOrchestrator } from '../src/orchestrator.js';
import { ReviewReportSchema } from '../src/types/report-types.js';

const { mockQuery } = vi.hoisted(() => ({
  mockQuery: vi.fn()
}));

vi.mock('@anthropic-ai/claude-agent-sdk', () => ({
  query: mockQuery
}));

vi.mock('../src/config/mcp-config.js', () => ({
  mcpServersConfig: {
    github: {},
    eslint: {}
  }
}));

const sampleReport = {
  pullRequest: {
    owner: 'octocat',
    repo: 'Hello-World',
    number: 1
  },
  fileReviews: [],
  summary: {
    totalFiles: 0,
    overallScore: 100,
    criticalIssues: 0,
    highPriorityTests: 0,
    refactoringOpportunities: 0
  },
  recommendations: [],
  metadata: {
    analyzedAt: '2026-12-13T00:00:00Z',
    duration: 100,
    agentVersions: {
      codeQualityAnalyzer: '1.0.0',
      testCoverageAnalyzer: '1.0.0',
      refactoringSuggester: '1.0.0'
    }
  }
};

function successfulResponse() {
  return {
    async *[Symbol.asyncIterator]() {
      yield {
        type: 'result',
        subtype: 'success',
        structured_output: sampleReport
      };
    }
  };
}

function failedResponse() {
  return {
    async *[Symbol.asyncIterator]() {
      yield {
        type: 'result',
        subtype: 'error',
        errors: ['Mock review failure']
      };
    }
  };
}

describe('CodeReviewOrchestrator', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GITHUB_TOKEN = 'test-token';
    process.env.ANTHROPIC_MODEL = 'test-model';
  });

  it('should initialize with default options', () => {
    const orchestrator = new CodeReviewOrchestrator();

    expect(orchestrator).toBeDefined();
  });

  it('should initialize with custom options', () => {
    const orchestrator = new CodeReviewOrchestrator({
      model: 'test-model'
    });

    expect(orchestrator).toBeDefined();
  });

  it('should register all three subagents and MCP tools', async () => {
    mockQuery.mockReturnValue(successfulResponse());

    const orchestrator = new CodeReviewOrchestrator({
      model: 'test-model'
    });

    await orchestrator.reviewPullRequest('octocat', 'Hello-World', 1);

    expect(mockQuery).toHaveBeenCalled();

    const queryOptions = mockQuery.mock.calls[0][0];

    expect(queryOptions.options.allowedTools).toContain('Task');
    expect(queryOptions.options.allowedTools).toContain('mcp__github__*');
    expect(queryOptions.options.allowedTools).toContain('mcp__eslint__*');

    expect(queryOptions.options.agents).toHaveProperty(
      'codeQualityAnalyzer'
    );
    expect(queryOptions.options.agents).toHaveProperty(
      'testCoverageAnalyzer'
    );
    expect(queryOptions.options.agents).toHaveProperty(
      'refactoringSuggester'
    );
  });

  it('should aggregate results into a ReviewReport', async () => {
    mockQuery.mockReturnValue(successfulResponse());

    const orchestrator = new CodeReviewOrchestrator({
      model: 'test-model'
    });

    const result = await orchestrator.reviewPullRequest(
      'octocat',
      'Hello-World',
      1
    );

    expect(result.pullRequest.owner).toBe('octocat');
    expect(result.pullRequest.repo).toBe('Hello-World');
    expect(result.pullRequest.number).toBe(1);
    expect(result.summary.totalFiles).toBe(0);
  });

  it('should validate structured output using Zod schema', async () => {
    mockQuery.mockReturnValue(successfulResponse());

    const orchestrator = new CodeReviewOrchestrator({
      model: 'test-model'
    });

    const result = await orchestrator.reviewPullRequest(
      'octocat',
      'Hello-World',
      1
    );

    expect(() => ReviewReportSchema.parse(result)).not.toThrow();
  });

  it('should reject invalid structured output', async () => {
    mockQuery.mockReturnValue({
      async *[Symbol.asyncIterator]() {
        yield {
          type: 'result',
          subtype: 'success',
          structured_output: {
            invalid: true
          }
        };
      }
    });

    const orchestrator = new CodeReviewOrchestrator({
      model: 'test-model'
    });

    await expect(
      orchestrator.reviewPullRequest('octocat', 'Hello-World', 1)
    ).rejects.toThrow();
  });

  it('should handle SDK review failures', async () => {
    mockQuery.mockReturnValue(failedResponse());

    const orchestrator = new CodeReviewOrchestrator({
      model: 'test-model'
    });

    await expect(
      orchestrator.reviewPullRequest('octocat', 'Hello-World', 1)
    ).rejects.toThrow('Mock review failure');
  });

  it.skip('should review a real small PR', async () => {
    // Manual integration test:
    // Ensure ANTHROPIC_API_KEY (or supported Claude authentication)
    // and GITHUB_TOKEN are configured.
    // Run: npm run dev -- octocat Hello-World 1
    // This reviews PR #1 from octocat/Hello-World.
  });
});

