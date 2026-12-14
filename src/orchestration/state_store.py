import json
import sqlite3
from pathlib import Path


class TieredStateStore:
    def __init__(self, database_path):
        self.database_path = Path(database_path)
        self.database_path.parent.mkdir(parents=True, exist_ok=True)

        with sqlite3.connect(self.database_path) as connection:
            connection.execute("""
                CREATE TABLE IF NOT EXISTS defects (
                    id TEXT PRIMARY KEY,
                    run_id TEXT NOT NULL,
                    status TEXT NOT NULL,
                    severity TEXT NOT NULL,
                    description TEXT NOT NULL
                )
            """)

    def add_defect(self, run_id, defect):
        with sqlite3.connect(self.database_path) as connection:
            connection.execute(
                """INSERT OR REPLACE INTO defects
                   (id, run_id, status, severity, description)
                   VALUES (?, ?, ?, ?, ?)""",
                (
                    defect["id"],
                    run_id,
                    defect["status"],
                    defect["severity"],
                    defect["description"],
                ),
            )

    def get_defects(self, run_id, status=None):
        query = "SELECT * FROM defects WHERE run_id = ?"
        parameters = [run_id]

        if status:
            query += " AND status = ?"
            parameters.append(status)

        with sqlite3.connect(self.database_path) as connection:
            rows = connection.execute(query, parameters).fetchall()

        return [
            {
                "id": row[0],
                "run_id": row[1],
                "status": row[2],
                "severity": row[3],
                "description": row[4],
            }
            for row in rows
        ]

    def recover(self, run_id):
        return self.get_defects(run_id)

    def export_state(self, run_id, output_directory):
        output = Path(output_directory)
        output.mkdir(parents=True, exist_ok=True)

        defects = self.get_defects(run_id)

        hot = [d for d in defects if d["severity"] == "critical"]
        warm = [d for d in defects if d["severity"] == "high"]
        cold = [d for d in defects if d["severity"] not in ("critical", "high")]

        (output / "hot_state.json").write_text(json.dumps(hot, indent=2))
        (output / "warm_state.json").write_text(json.dumps(warm, indent=2))

        with (output / "cold_state.jsonl").open("w") as file:
            for defect in cold:
                file.write(json.dumps(defect) + "\n")

        return {"hot": hot, "warm": warm, "cold": cold}
