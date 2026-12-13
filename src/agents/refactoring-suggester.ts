
import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { REFACTORING_SUGGESTER_PROMPT } from '../prompts/index.js';

export const refactoringSuggester: AgentDefinition = {
  description:
    'Analyzes source code and recommends practical refactoring and architectural improvements.',
  tools: ['Skill'],
  prompt: `${REFACTORING_SUGGESTER_PROMPT}

Before analysis, use the javascript-best-practices skill when the provided code contains JavaScript or TypeScript. Apply relevant guidance from the skill, but report only findings supported by the provided code.

Return a structured result containing:
- file
- suggestions
- summary

Only recommend changes supported by the provided code. Prefer practical improvements over unnecessary rewrites.`,
  model: 'inherit'
};

