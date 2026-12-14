import { mkdir, writeFile } from "node:fs/promises";
import { ClaimsLoop } from "./claims-loop.js";

async function main() {
  const runId = `claims-${new Date().toISOString().replace(/[:.]/g, "-")}`;

  const loop = new ClaimsLoop();

  const result = loop.run([
    { id: "C1", description: "Valid claim" },
    { id: "C2", description: "Invalid claim" },
    { id: "C3", description: "Blocked claim" }
  ]);

  const outputDir = "submission/system1_agentic_loop";
  await mkdir(outputDir, { recursive: true });

  const runArtifacts = result.decisions.map((decision) =>
    JSON.stringify({
      run_id: runId,
      claim_id: decision.claimId,
      routing_decision: decision.action,
      reason: decision.reason
    })
  );

  const traces = result.trace.map((turn) =>
    JSON.stringify({
      run_id: runId,
      ...turn
    })
  );

  await writeFile(
    `${outputDir}/run_artifact.jsonl`,
    runArtifacts.join("\n") + "\n"
  );

  await writeFile(
    `${outputDir}/trace_stop_reason.jsonl`,
    traces.join("\n") + "\n"
  );

  console.log("Run ID:", runId);
  console.log("Routing decisions:", result.decisions.length);
  console.log("Stop-reason traces:", result.trace.length);
  console.log("Evidence saved to:", outputDir);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
