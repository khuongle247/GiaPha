/**
 * agent-planner.js
 * Planner agent module for the Modular Agent Runtime.
 * Wraps executeAgent for use with AgentRuntime.registerAgent().
 */

const { executeAgent } = require("./agent-executor");

async function execute(rootDir, projectDir, role, options = {}) {
  return executeAgent(rootDir, projectDir, role, options);
}

module.exports = { execute };
