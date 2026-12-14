# System 3 — Orchestration and Tiered State

## Implementation

Implemented a SQLite-backed state store with SQL-filtered defect retrieval.

The implementation exports state into three tiers:
- Hot: critical defects.
- Warm: high-severity defects.
- Cold: remaining defects.

Persistent state can be recovered by reopening the SQLite database.
Separate run IDs provide parent/fork data isolation.

## Run Evidence

Run ID: orchestration-20261214T061744Z

- SQL-filtered open defects: 2
- Recovered parent defects: 3
- Hot-state file size: 179 bytes
- Parent defect IDs: D001, D002, D003
- Fork defect ID: F001

## Evidence Files

- `runs/orchestration-20261214T061744Z/run_artifact.jsonl`
- `runs/orchestration-20261214T061744Z/hot_state.json`
- `runs/orchestration-20261214T061744Z/warm_state.json`
- `runs/orchestration-20261214T061744Z/cold_state.jsonl`
- `hot_state_size.txt`
- `fork_evidence.md`
- `test_output.txt`

## Limitations

This is a local SQLite-based orchestration demonstrator.
Crash recovery is demonstrated by reopening persistent database state, not by testing recovery from an actual process or machine crash. Fork isolation uses separate run IDs in a shared database rather than separate processes.
