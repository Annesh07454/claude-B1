# System 1: Stop-Reason-Driven Agentic Loop

## Implementation

Implemented a claims-processing loop in `src/agentic-loop/claims-loop.ts`.

The loop supports:
- Accepting verified claims.
- Rejecting invalid claims.
- Escalating uncertain claims for human review.
- Continuing when the evaluator returns `continue`.
- Escalating when the maximum turn limit is reached.

## Termination Logic

The termination and routing logic is implemented in `ClaimsLoop.run()` in `src/agentic-loop/claims-loop.ts`.

The loop evaluates the stop reason and determines whether to continue processing or finish with a routing decision.

## Execution Evidence

Run ID: `claims-2026-12-14T06-05-11-790Z`

Three claims were processed:

| Claim | Stop reason | Routing decision |
|---|---|---|
| C1 | completed | accept |
| C2 | completed | reject |
| C3 | needs_review | escalate |

Evidence:
- `run_artifact.jsonl`
- `trace_stop_reason.jsonl`
- `test_output.txt`

Every recorded claim has a routing outcome, and every recorded turn contains a stop reason.

## Test Evidence

- Python evidence tests: 3 passed.
- TypeScript tests: 34 passed, 1 skipped.
- TypeScript build: successful.

## Limitation

The current implementation uses a deterministic evaluator injected into the claims loop. Live Claude Agent SDK stop-reason integration has not yet been demonstrated.
