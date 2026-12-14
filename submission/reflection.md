
# Project Reflection — Harness Engineering

## Project Overview

This project implements and evaluates four engineering systems for a multi-agent code review workflow.

The implementation includes:
- Stop-reason-driven claim routing.
- Priority-based context management.
- SQLite-backed orchestration and tiered state.
- Claude Code project configuration and a forked read-only review skill.

## System 1: Agentic Loop

Implementation:
- `src/agentic-loop/claims-loop.ts`
- `src/agentic-loop/run-claims-loop.ts`

Run ID: `claims-2026-12-14T06-05-11-790Z`

The workflow records a routing decision and stop reason for each claim.

Observed outcomes:
- C1: completed — accepted.
- C2: completed — rejected.
- C3: needs_review — escalated.

Evidence:
- `submission/system1_agentic_loop/run_artifact.jsonl`
- `submission/system1_agentic_loop/trace_stop_reason.jsonl`
- `submission/system1_agentic_loop/test_output.txt`
- `submission/system1_agentic_loop/reflection.md`

The evaluator is deterministic and injected into the loop. Integration with live Claude Agent SDK stop reasons has not been demonstrated.

## System 2: Context Strategy

Implementation:
- `src/context/context-manager.ts`
- `src/context/run-context-evaluation.ts`

Run ID: `context-2026-12-14T06-11-25-298Z`

Evaluation results:

| Metric | Result |
|---|---:|
| Raw estimated tokens | 1566 |
| Assembled estimated tokens | 96 |
| Context reduction | 94% |
| Normal evaluation | 6/6 |
| Control evaluation | 3/6 |

The normal evaluation passed all six questions. The control evaluation passed three and failed three.

Evidence:
- `submission/system2_context/runs/context-2026-12-14T06-11-25-298Z/budget.json`
- `submission/system2_context/runs/context-2026-12-14T06-11-25-298Z/eval.jsonl`
- `submission/system2_context/runs/context-2026-12-14T06-11-25-298Z/eval_control.jsonl`
- `submission/system2_context/test_output.txt`
- `submission/system2_context/reflection.md`

Token counts use a character-based estimation method, not the actual Claude tokenizer. Evaluations use synthetic data and deterministic evaluation logic rather than live model responses.

## System 3: Orchestration and Tiered State

Implementation:
- `src/orchestration/state_store.py`
- `src/orchestration/run_orchestration.py`

Run ID: `orchestration-20261214T061744Z`

Observed results:
- SQL-filtered open defects: 2.
- Recovered parent defects: 3.
- Hot-state file size: 179 bytes.
- Parent defect IDs: D001, D002, D003.
- Fork defect ID: F001.

The implementation uses SQLite persistence, SQL filtering, and hot, warm, and cold state exports. Separate run IDs demonstrate parent and fork data isolation.

Evidence:
- `submission/system3_orchestration/run_artifact.json`
- `submission/system3_orchestration/runs/orchestration-20261214T061744Z/run_artifact.jsonl`
- `submission/system3_orchestration/runs/orchestration-20261214T061744Z/hot_state.json`
- `submission/system3_orchestration/runs/orchestration-20261214T061744Z/warm_state.json`
- `submission/system3_orchestration/runs/orchestration-20261214T061744Z/cold_state.jsonl`
- `submission/system3_orchestration/hot_state_size.txt`
- `submission/system3_orchestration/fork_evidence.md`
- `submission/system3_orchestration/test_output.txt`
- `submission/system3_orchestration/reflection.md`

Crash recovery is demonstrated by reopening persistent SQLite state, not by testing an actual process or machine crash. Fork isolation uses separate run IDs in a shared database, not separate processes.

## System 4: Claude Code Configuration

Configuration files:
- `CLAUDE.md`
- `.claude/rules/typescript.md`
- `.claude/rules/testing.md`
- `.claude/commands/review-check.md`
- `.claude/skills/read-only-review/SKILL.md`

The project instructions import the TypeScript and testing rules. The read-only review skill uses:
- `context: fork`
- `agent: Explore`

The configuration validator checks required files, imports, rule frontmatter, fork settings, and read-only restrictions.

Validation result: `OK`.

Evidence:
- `submission/system4_claude_config/test_output.txt`
- `submission/system4_claude_config/validator_output.txt`

## Automated Testing Results

Python tests:
- System 1 evidence tests: 3 passed.
- System 2 evidence tests: 3 passed.
- System 3 state-store tests: 4 passed.
- System 4 configuration tests: 6 passed.
- Total Python tests: 16 passed.

TypeScript tests:
- 34 passed.
- 1 skipped.

Build:
- `npm run build` completed successfully.

## Enforcement and Limitations

Deterministic enforcement is implemented through:
- Claim routing and stop-reason recording.
- Priority-based context selection.
- SQL-filtered state retrieval and run isolation.
- Configuration validation and automated tests.

Prompt-based instructions are maintained through `CLAUDE.md`, project rules, the review command, and the read-only skill.

The evidence demonstrates local implementations and automated tests. It does not establish live Claude model integration, actual Claude tokenizer measurements, or production multi-process orchestration.

## Conclusion

All four systems have local implementations and recorded evidence. The automated tests and build provide repeatable validation of the implemented behavior. The limitations above identify areas that would require further integration and testing.

