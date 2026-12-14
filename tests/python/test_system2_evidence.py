import json
from pathlib import Path

FOLDER = Path("submission/system2_context")


def test_context_evidence_files_exist():
    assert (FOLDER / "eval.jsonl").is_file()
    assert (FOLDER / "eval_control.jsonl").is_file()
    assert (FOLDER / "reflection.md").is_file()


def test_context_budget_shows_reduction():
    budget_files = list((FOLDER / "runs").glob("*/budget.json"))
    assert budget_files

    budget = json.loads(budget_files[0].read_text())

    assert budget["raw_tokens"] > budget["assembled_tokens"]
    assert budget["reduction_percent"] >= 50


def test_normal_and_control_evaluations_have_six_records():
    normal = [
        json.loads(line)
        for line in (FOLDER / "eval.jsonl").read_text().splitlines()
        if line
    ]

    control = [
        json.loads(line)
        for line in (FOLDER / "eval_control.jsonl").read_text().splitlines()
        if line
    ]

    assert len(normal) == 6
    assert len(control) == 6
