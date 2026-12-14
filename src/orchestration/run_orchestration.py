import json
from datetime import datetime, timezone
from pathlib import Path

from src.orchestration.state_store import TieredStateStore


OUTPUT = Path("submission/system3_orchestration")
RUN_ID = "orchestration-" + datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
FORK_ID = RUN_ID + "-fork"

store = TieredStateStore(OUTPUT / "state.db")

defects = [
    {
        "id": "D001",
        "status": "open",
        "severity": "critical",
        "description": "Authentication service failure",
    },
    {
        "id": "D002",
        "status": "open",
        "severity": "high",
        "description": "API response timeout",
    },
    {
        "id": "D003",
        "status": "closed",
        "severity": "low",
        "description": "Formatting issue",
    },
]

for defect in defects:
    store.add_defect(RUN_ID, defect)

# Fork receives its own independent defect.
store.add_defect(FORK_ID, {
    "id": "F001",
    "status": "open",
    "severity": "low",
    "description": "Fork-only test defect",
})

run_directory = OUTPUT / "runs" / RUN_ID
run_directory.mkdir(parents=True, exist_ok=True)

tiers = store.export_state(RUN_ID, run_directory)

# SQL-filtered defect slice.
open_defects = store.get_defects(RUN_ID, status="open")

with (run_directory / "run_artifact.jsonl").open("w") as file:
    file.write(json.dumps({
        "run_id": RUN_ID,
        "event": "run_started",
    }) + "\n")

    for defect in open_defects:
        file.write(json.dumps({
            "run_id": RUN_ID,
            "event": "defect_selected",
            "defect": defect,
        }) + "\n")

    file.write(json.dumps({
        "run_id": RUN_ID,
        "event": "state_exported",
        "hot": len(tiers["hot"]),
        "warm": len(tiers["warm"]),
        "cold": len(tiers["cold"]),
    }) + "\n")

# Measure the actual serialized hot-state file.
hot_file = run_directory / "hot_state.json"
hot_size = hot_file.stat().st_size

(OUTPUT / "hot_state_size.txt").write_text(
    f"Run ID: {RUN_ID}\n"
    f"Hot state file: {hot_file}\n"
    f"Hot state size: {hot_size} bytes\n"
)

# Reopen the database to demonstrate recovery.
recovered = TieredStateStore(OUTPUT / "state.db").recover(RUN_ID)

parent_ids = [d["id"] for d in recovered]
fork_ids = [
    d["id"] for d in store.get_defects(FORK_ID)
]

(OUTPUT / "fork_evidence.md").write_text(
    f"# Fork isolation evidence\n\n"
    f"- Parent run: `{RUN_ID}`\n"
    f"- Fork run: `{FORK_ID}`\n"
    f"- Parent defect IDs: {parent_ids}\n"
    f"- Fork defect IDs: {fork_ids}\n"
    f"- Parent and fork records are isolated by `run_id` SQL filtering.\n"
)

print("Run ID:", RUN_ID)
print("SQL-filtered open defects:", len(open_defects))
print("Recovered parent defects:", len(recovered))
print("Hot state size:", hot_size, "bytes")
print("Parent IDs:", parent_ids)
print("Fork IDs:", fork_ids)
print("System 3 evidence generated.")
