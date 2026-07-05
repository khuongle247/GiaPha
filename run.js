#!/usr/bin/env node

/**
 * run.js — Canonical Single Entrypoint for PromptAgent
 *
 * This is the ONLY supported production entrypoint.
 * All other entrypoints (CLI scripts, workflow/* direct execution) are
 * INTERNAL USE ONLY and should not be used for production startup.
 *
 * Usage:
 *   node run.js ProjectName
 *
 * Or via npm:
 *   npm start -- ProjectName
 */

const { runPipeline } = require("./workflow/pipeline-runner");

const projectName = process.argv[2];

if (!projectName) {
  console.log("Usage: node run.js ProjectName");
  console.log("  Example: node run.js my-project");
  process.exit(1);
}

(async () => {
  try {
    const result = await runPipeline(process.cwd(), projectName);
    console.log(JSON.stringify(result, null, 2));

    // Display prompt output path prominently if generated
    if (result.execution && result.execution.promptOutputPath) {
      console.log("\n=== PROMPT OUTPUT GENERATED ===");
      console.log(`File: ${result.execution.promptOutputPath}`);
      console.log(`Role: ${result.execution.role}`);
      console.log(`Artifact: ${result.execution.artifactPath || "N/A"}`);
      console.log("================================");
    }

    process.exit(result.ready ? 0 : 1);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
})();
