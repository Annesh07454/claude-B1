import { describe, it, expect } from "vitest";
import { ContextManager } from "../src/context/context-manager.js";

describe("ContextManager", () => {
  it("should estimate tokens from text", () => {
    const manager = new ContextManager();
    expect(manager.estimateTokens("12345678")).toBe(2);
  });

  it("should prioritize important context", () => {
    const manager = new ContextManager(10);

    const result = manager.assemble([
      { id: "low", content: "a".repeat(32), priority: 1 },
      { id: "high", content: "b".repeat(20), priority: 10 }
    ]);

    expect(result.items.map(item => item.id)).toContain("high");
    expect(result.items.map(item => item.id)).not.toContain("low");
  });

  it("should calculate context reduction", () => {
    const manager = new ContextManager(50);

    const result = manager.assemble([
      { id: "important", content: "a".repeat(80), priority: 10 },
      { id: "extra1", content: "b".repeat(400), priority: 1 },
      { id: "extra2", content: "c".repeat(400), priority: 1 }
    ]);

    expect(result.budget.rawTokens).toBeGreaterThan(0);
    expect(result.budget.assembledTokens).toBeLessThan(
      result.budget.rawTokens
    );
    expect(result.budget.reductionPercent).toBeGreaterThanOrEqual(50);
  });

  it("should return an empty context when no items are supplied", () => {
    const manager = new ContextManager();
    const result = manager.assemble([]);

    expect(result.items).toHaveLength(0);
    expect(result.budget.rawTokens).toBe(0);
  });
});
