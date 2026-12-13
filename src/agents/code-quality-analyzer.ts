
import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { CODE_QUALITY_ANALYZER_PROMPT } from '../prompts/index.js';

export const codeQualityAnalyzer: AgentDefinition = {
  description:
    'Analyzes source code for security, performance, maintainability, style, bug risks, and best-practice issues.',
  tools: ['Skill'],
  prompt: `${CODE_QUALITY_ANALYZER_PROMPT}

Before analysis, use the javascript-best-practices skill when the provided code contains JavaScript or TypeScript. Apply relevant guidance from the skill, but report only findings supported by the provided code.

Return a structured result containing:
- file
- issues
- overallScore from 0 to 100
- summary

Focus on concrete, actionable findings. Do not invent issues that are not supported by the code.`,
  model: 'inherit'
};

