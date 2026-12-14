export interface ContextItem {
  id: string;
  content: string;
  priority: number;
}

export interface ContextBudget {
  rawTokens: number;
  assembledTokens: number;
  reductionPercent: number;
  itemCount: number;
}

export class ContextManager {
  private maxTokens: number;

  constructor(maxTokens = 500) {
    this.maxTokens = maxTokens;
  }

  estimateTokens(text: string): number {
    return Math.ceil(text.length / 4);
  }

  assemble(items: ContextItem[]) {
    const rawTokens = items.reduce(
      (total, item) => total + this.estimateTokens(item.content),
      0
    );

    const sorted = [...items].sort(
      (a, b) => b.priority - a.priority
    );

    const selected: ContextItem[] = [];
    let usedTokens = 0;

    for (const item of sorted) {
      const tokens = this.estimateTokens(item.content);

      if (usedTokens + tokens <= this.maxTokens) {
        selected.push(item);
        usedTokens += tokens;
      }
    }

    const assembledTokens = selected.reduce(
      (total, item) => total + this.estimateTokens(item.content),
      0
    );

    const reductionPercent =
      rawTokens === 0
        ? 0
        : Math.round((1 - assembledTokens / rawTokens) * 100);

    const budget: ContextBudget = {
      rawTokens,
      assembledTokens,
      reductionPercent,
      itemCount: selected.length
    };

    return {
      items: selected,
      budget
    };
  }
}
