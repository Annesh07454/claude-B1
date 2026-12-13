
import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { TEST_COVERAGE_ANALYZER_PROMPT } from '../prompts/index.js';

export const testCoverageAnalyzer: AgentDefinition = {
  description:
    'Analyzes source code for test coverage gaps and identifies missing test cases.',
  tools: ['Skill'],
  prompt: `${TEST_COVERAGE_ANALYZER_PROMPT}

Before analysis, use the javascript-best-practices skill when the provided code contains JavaScript or TypeScript. Apply relevant guidance from the skill, but report only findings supported by the provided code.

Return a structured result containing:
- file
- hasTests
- testFiles
- untestedPaths
- coverageEstimate from 0 to 100
- summary

Be specific and base your findings only on the provided code and available test information.`,
  model: 'inherit'
};

