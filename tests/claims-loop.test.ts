import { describe, it, expect } from "vitest";
import { ClaimsLoop } from "../src/agentic-loop/claims-loop.js";

describe("ClaimsLoop", () => {
  const loop = new ClaimsLoop();

  it("should accept verified claims", () => {
    const result = loop.run([{ id: "C1", description: "Valid claim" }]);
    expect(result.decisions[0].action).toBe("accept");
  });

  it("should reject invalid claims", () => {
    const result = loop.run([{ id: "C2", description: "Invalid claim" }]);
    expect(result.decisions[0].action).toBe("reject");
  });

  it("should escalate uncertain claims", () => {
    const result = loop.run([{ id: "C3", description: "Blocked claim" }]);
    expect(result.decisions[0].action).toBe("escalate");
  });

  it("should record stop reasons for every claim", () => {
    const result = loop.run([
      { id: "C1", description: "Valid claim" },
      { id: "C2", description: "Invalid claim" },
      { id: "C3", description: "Blocked claim" }
    ]);

    expect(result.trace).toHaveLength(3);

    for (const trace of result.trace) {
      expect(trace.stop_reason).toBeTruthy();
    }
  });

  it("should produce a routing decision for every claim", () => {
    const claims = [
      { id: "C1", description: "Valid claim" },
      { id: "C2", description: "Invalid claim" },
      { id: "C3", description: "Blocked claim" }
    ];

    const result = loop.run(claims);
    expect(result.decisions).toHaveLength(claims.length);
  });

  it("should continue when the evaluator returns continue", () => {
    let calls = 0;

    const multiTurnLoop = new ClaimsLoop({
      evaluator: {
        evaluate: (claim) => {
          calls++;

          if (calls === 1) {
            return {
              claimId: claim.id,
              status: "uncertain",
              evidence: [],
              stopReason: "continue"
            };
          }

          return {
            claimId: claim.id,
            status: "verified",
            evidence: ["Verified on second turn"],
            stopReason: "completed"
          };
        }
      }
    });

    const result = multiTurnLoop.run([
      { id: "C4", description: "Check claim" }
    ]);

    expect(result.trace).toHaveLength(2);
    expect(result.trace[0].stop_reason).toBe("continue");
    expect(result.decisions[0].action).toBe("accept");
  });

  it("should escalate when maximum turns are reached", () => {
    const limitedLoop = new ClaimsLoop({
      maxTurns: 2,
      evaluator: {
        evaluate: (claim) => ({
          claimId: claim.id,
          status: "uncertain",
          evidence: [],
          stopReason: "continue"
        })
      }
    });

    const result = limitedLoop.run([
      { id: "C5", description: "Unresolved claim" }
    ]);

    expect(result.trace).toHaveLength(3);
    expect(result.trace[2].stop_reason).toBe("max_turns");
    expect(result.decisions[0].action).toBe("escalate");
  });
});
