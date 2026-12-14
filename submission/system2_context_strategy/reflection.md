# System 2: Context Strategy

## Implementation

Implemented priority-based context assembly in `src/context/context-manager.ts`.

The context manager:
- Estimates token usage.
- Sorts context items by priority.
- Selects items within the configured token budget.
- Records raw and assembled context sizes.

## Evaluation Results

Run ID: `context-2026-12-14T06-11-25-298Z`

| Metric | Result |
|---|---:|
| Raw estimated tokens | 1566 |
| Assembled estimated tokens | 96 |
| Context reduction | 94% |
| Normal evaluation | 6/6 |
| Control evaluation | 3/6 |

The normal evaluation succeeded on all six questions. The control evaluation succeeded on only three questions and failed on Q4, Q5, and Q6.

## Evidence Files

- `runs/context-2026-12-14T06-11-25-298Z/budget.json`
- `runs/context-2026-12-14T06-11-25-298Z/eval.jsonl`
- `runs/context-2026-12-14T06-11-25-298Z/eval_control.jsonl`
- `test_output.txt`

## Test Evidence

Python evidence tests: 3 passed.

## Limitations

The token counts use a character-based estimation method rather than the actual Claude tokenizer. The evaluation uses synthetic test data and a deterministic evaluation process, not live Claude model responses.
