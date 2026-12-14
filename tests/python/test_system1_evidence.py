import json
from pathlib import Path


def test_agentic_loop_evidence_files_exist():
    folder = Path("submission/system1_agentic_loop")

    assert (folder / "run_artifact.jsonl").is_file()
    assert (folder / "trace_stop_reason.jsonl").is_file()
    assert (folder / "reflection.md").is_file()


def test_run_artifact_contains_valid_json():
    path = Path("submission/system1_agentic_loop/run_artifact.jsonl")
    rows = [json.loads(line) for line in path.read_text().splitlines() if line]

    assert rows
    assert all(isinstance(row, dict) for row in rows)


def test_stop_reason_trace_contains_valid_json():
    path = Path("submission/system1_agentic_loop/trace_stop_reason.jsonl")
    rows = [json.loads(line) for line in path.read_text().splitlines() if line]

    assert rows
    assert all(isinstance(row, dict) for row in rows)
