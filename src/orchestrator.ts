
import { query } from '@anthropic-ai/claude-agent-sdk';
import { codeQualityAnalyzer } from './agents/code-quality-analyzer.js';
import { testCoverageAnalyzer } from './agents/test-coverage-analyzer.js';
import { refactoringSuggester } from './agents/refactoring-suggester.js';
import { mcpServersConfig } from './config/mcp.config.js';
import { buildOrchestratorPrompt } from './prompts/orchestrator.prompt.js';
import {
  ReviewReportSchema,
  ReviewReportJSONSchema,
  type ReviewReport
} from './types/report-types.js';
import { logger } from './utils/logger.js';

interface OrchestratorOptions {
  model?: string;
}

export class CodeReviewOrchestrator {
  private model: string;

  constructor(options: OrchestratorOptions = {}) {
    this.model =
      options.model ||
      process.env.ANTHROPIC_MODEL ||
      'claude-sonnet-4-5-20250929';
  }

  async reviewPullRequest(
    owner: string,
    repo: string,
    prNumber: number
  ): Promise<ReviewReport> {
    const prompt = buildOrchestratorPrompt(owner, repo, prNumber);

    const agents = {
      codeQualityAnalyzer,
      testCoverageAnalyzer,
      refactoringSuggester
    };

    const allowedTools = [
      'Task',
      'Skill',
      'mcp__github__*',
      'mcp__eslint__*'
    ];

    logger.info(`Starting review for ${owner}/${repo}#${prNumber}`);

    const startTime = Date.now();
    const response = query({
      prompt,
      options: {
        model: this.model,
        settingSources: ['project'],
        agents,
        mcpServers: mcpServersConfig,
        allowedTools,

        canUseTool: async (toolName, input) => {
          const isAllowed =
            toolName === 'Task' ||
            toolName === 'Skill' ||
            toolName.startsWith('mcp__github__') ||
            toolName.startsWith('mcp__eslint__');

          if (isAllowed) {
            return {
              behavior: 'allow',
              updatedInput: input
            };
          }

          return {
            behavior: 'deny',
            message: `Tool not permitted: ${toolName}`
          };
        },

        outputFormat: {
          type: 'json_schema',
          schema: ReviewReportJSONSchema
        }
      }
    });

    let report: ReviewReport | undefined;

    for await (const message of response) {
      if (message.type === 'result') {
        if (message.subtype === 'success') {
          report = ReviewReportSchema.parse(message.structured_output);
        } else {
          throw new Error(
            'Code review failed: ' + JSON.stringify(message)
          );
        }
      }
    }

    if (!report) {
      throw new Error('No structured review report was generated.');
    }

    report.pullRequest = {
      owner,
      repo,
      number: prNumber
    };

    report.metadata = {
      ...report.metadata,
      analyzedAt: new Date().toISOString(),
      duration: Date.now() - startTime,
      agentVersions: {
        codeQualityAnalyzer: '1.0.0',
        testCoverageAnalyzer: '1.0.0',
        refactoringSuggester: '1.0.0'
      }
    };

    logger.info(`Review completed for ${owner}/${repo}#${prNumber}`);

    return ReviewReportSchema.parse(report);
  }
}

