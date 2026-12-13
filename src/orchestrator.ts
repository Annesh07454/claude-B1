
import { query } from '@anthropic-ai/claude-agent-sdk';
import type {
  AgentDefinition,
  SDKSystemMessage
} from '@anthropic-ai/claude-agent-sdk';

import {
  codeQualityAnalyzer,
  testCoverageAnalyzer,
  refactoringSuggester
} from './agents/index.js';

import { mcpServersConfig } from './config/mcp.config.js';
import { buildOrchestratorPrompt } from './prompts/index.js';
import {
  ReviewReportSchema,
  ReviewReportJSONSchema
} from './types/report-types.js';
import type { ReviewReport } from './types/report-types.js';

export interface OrchestratorOptions {
  model?: string;
  maxTurns?: number;
}

export class CodeReviewOrchestrator {
  private readonly options: OrchestratorOptions;

  constructor(options: OrchestratorOptions = {}) {
    this.options = options;
  }

  async reviewPullRequest(
    owner: string,
    repo: string,
    prNumber: number
  ): Promise<ReviewReport> {
    const startTime = Date.now();

    const agents: Record<string, AgentDefinition> = {
      codeQualityAnalyzer,
      testCoverageAnalyzer,
      refactoringSuggester
    };

    const allowedTools = [
      'Task',
      ...Object.keys(mcpServersConfig).map(
        serverName => `mcp__${serverName}__*`
      )
    ];

    const response = query({
      prompt: buildOrchestratorPrompt(owner, repo, prNumber),
      options: {
        model: this.options.model || process.env.ANTHROPIC_MODEL,
        maxTurns: this.options.maxTurns || 30,
        settingSources: ['project'],
        agents,
        mcpServers: mcpServersConfig,
        allowedTools,

        canUseTool: async (toolName, input) => {
          if (
            toolName.startsWith('mcp__github__') ||
            toolName.startsWith('mcp__eslint__')
          ) {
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

    for await (const message of response) {
      if (message.type === 'system' && message.subtype === 'init') {
        const initMessage: SDKSystemMessage = message;

        console.log('Available tools:', initMessage.tools);
        console.log('Connected MCP servers:', initMessage.mcp_servers);
        console.log('Registered agents:', initMessage.agents);
        console.log('Loaded skills:', initMessage.skills);

        continue;
      }

      if (message.type !== 'result') {
        continue;
      }

      console.log(
        'RESULT MESSAGE:',
        JSON.stringify(message, null, 2)
      );

      if (message.subtype !== 'success') {
        const errors = 'errors' in message ? message.errors : [];

        throw new Error(
          `Code review failed: ${errors.join('; ') || message.subtype}`
        );
      }

      if (message.structured_output === undefined) {
        throw new Error(
          `Code review returned no structured output. Model response: ${message.result}`
        );
      }

      const result = ReviewReportSchema.parse(
        message.structured_output
      );

      return {
        ...result,
        pullRequest: {
          owner,
          repo,
          number: prNumber
        },
        metadata: {
          ...result.metadata,
          analyzedAt:
            result.metadata?.analyzedAt || new Date().toISOString(),
          duration: Date.now() - startTime,
          agentVersions: {
            codeQualityAnalyzer: '1.0.0',
            testCoverageAnalyzer: '1.0.0',
            refactoringSuggester: '1.0.0'
          }
        }
      };
    }

    throw new Error('Code review completed without a result');
  }
}

