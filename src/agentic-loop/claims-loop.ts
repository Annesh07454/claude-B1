export type StopReason =
  | "continue"
  | "completed"
  | "needs_review"
  | "blocked"
  | "max_turns";

export type ClaimStatus = "verified" | "rejected" | "uncertain";

export interface Claim {
  id: string;
  description: string;
}

export interface ClaimResult {
  claimId: string;
  status: ClaimStatus;
  evidence: string[];
  stopReason: StopReason;
}

export interface RoutingDecision {
  claimId: string;
  action: "accept" | "reject" | "escalate";
  reason: string;
}

export interface TurnTrace {
  claimId: string;
  turn: number;
  stop_reason: StopReason;
  action: RoutingDecision["action"] | "continue";
}

export interface ClaimsLoopResult {
  decisions: RoutingDecision[];
  trace: TurnTrace[];
}

export interface ClaimEvaluator {
  evaluate(claim: Claim, turn: number): ClaimResult;
}

export class ClaimsLoop {
  private maxTurns: number;
  private evaluator: ClaimEvaluator;

  constructor(options: {
    maxTurns?: number;
    evaluator?: ClaimEvaluator;
  } = {}) {
    this.maxTurns = options.maxTurns ?? 3;

    this.evaluator = options.evaluator ?? {
      evaluate: (claim) => {
        const description = claim.description.toLowerCase();

        if (description.includes("blocked")) {
          return {
            claimId: claim.id,
            status: "uncertain",
            evidence: [],
            stopReason: "needs_review"
          };
        }

        if (description.includes("invalid")) {
          return {
            claimId: claim.id,
            status: "rejected",
            evidence: ["Claim marked invalid"],
            stopReason: "completed"
          };
        }

        return {
          claimId: claim.id,
          status: "verified",
          evidence: ["Claim passed deterministic validation"],
          stopReason: "completed"
        };
      }
    };
  }

  run(claims: Claim[]): ClaimsLoopResult {
    const decisions: RoutingDecision[] = [];
    const trace: TurnTrace[] = [];

    for (const claim of claims) {
      let finished = false;
      let turn = 0;

      while (!finished && turn < this.maxTurns) {
        turn++;

        const result = this.evaluator.evaluate(claim, turn);

        if (result.stopReason === "continue") {
          trace.push({
            claimId: claim.id,
            turn,
            stop_reason: "continue",
            action: "continue"
          });
          continue;
        }

        let decision: RoutingDecision;

        if (result.stopReason === "completed" &&
            result.status === "verified") {
          decision = {
            claimId: claim.id,
            action: "accept",
            reason: "Claim verified"
          };
        } else if (result.stopReason === "completed" &&
                   result.status === "rejected") {
          decision = {
            claimId: claim.id,
            action: "reject",
            reason: "Claim rejected"
          };
        } else {
          decision = {
            claimId: claim.id,
            action: "escalate",
            reason: "Human review required"
          };
        }

        decisions.push(decision);

        trace.push({
          claimId: claim.id,
          turn,
          stop_reason: result.stopReason,
          action: decision.action
        });

        finished = true;
      }

      if (!finished) {
        decisions.push({
          claimId: claim.id,
          action: "escalate",
          reason: "Maximum turns reached"
        });

        trace.push({
          claimId: claim.id,
          turn,
          stop_reason: "max_turns",
          action: "escalate"
        });
      }
    }

    return { decisions, trace };
  }
}
