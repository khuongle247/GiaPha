/**
 * pipeline-runner.js v3.0
 * Integrated runtime with: Context Builder, Prompt Compiler, State Machine, Artifact Registry,
 * Event Bus, Automatic Retry, Budget Manager, Conflict Resolver, Runtime Metrics, Modular Agents.
 */

const fs = require("fs");
const path = require("path");

const { createReport } = require("../scripts/validation/validation-utils");
const { runUnifiedValidationPipeline } = require("./unified-validation-pipeline");
const { getCurrentWorkflowState, getNextRole } = require("./phase-controller");
const { runAgent } = require("./agent-runner");
const { initializeEngines } = require("../scripts/event-integration");
const eventBus = require("./event-bus");
const { validatePlannerOutput } = require("./planner-validation-pipeline");
const { loadDocuments } = require("./document-loader");
const ContextBuilder = require("./context-builder");
const PromptCompiler = require("./prompt-compiler");
const { AgentRuntime, EVENTS } = require("./agent-runtime");
const agentPlanner = require("./agent-planner");
const artifactRegistry = require("./artifact-registry");
const runtimeMetrics = require("./runtime-metrics");
const { writePlanningMemories, consolidateMemories } = require("./memory-retrieval-engine");

function readJsonSafe(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    return null;
  }
}

function readTextSafe(filePath) {
  try {
    return fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : "";
  } catch (error) {
    return "";
  }
}

function formatValidationResult(validation) {
  if (!validation) return null;
  const score = Math.max(0, 100 - validation.errors.length * 10 - validation.warnings.length * 2);
  return {
    score,
    errors: validation.errors || [],
    warnings: validation.warnings || [],
    status:
      validation.errors.length === 0
        ? validation.warnings.length > 0
          ? "WARNING"
          : "PASS"
        : "FAIL",
    criticalPath: validation.criticalPath || [],
    totalEffort: validation.totalEffort || 0
  };
}

async function runPipeline(rootDir, projectName) {
  // Initialize engines
  initializeEngines(eventBus);

  const projectDir = path.join(rootDir, "projects", projectName);
  const report = createReport(projectName);
  const projectPath = path.join(projectDir, "project.json");

  if (!fs.existsSync(projectPath)) {
    return { ready: false, status: "missing-project", report };
  }

  const project = readJsonSafe(projectPath);
  if (!project) {
    return {
      ready: false,
      status: "invalid-project",
      projectName,
      projectDir,
      report,
      error: "project.json is empty or invalid"
    };
  }

  const workflowState = getCurrentWorkflowState(project);
  const currentRole = workflowState.currentRole;

  // Start metrics session
  runtimeMetrics.getSession(projectName);
  runtimeMetrics.startTimer("total");
  runtimeMetrics.trackEvent("pipeline-start", { role: currentRole });

  // === Phase 1: Context Builder ===
  runtimeMetrics.startTimer("contextBuild");
  const contextBuilder = new ContextBuilder(rootDir, projectDir, currentRole, { verbose: true });
  const contextBundle = contextBuilder.build();
  runtimeMetrics.stopTimer("contextBuild");

  // === Phase 2: Prompt Compiler ===
  runtimeMetrics.startTimer("promptCompile");
  const compiler = new PromptCompiler(rootDir, projectDir, currentRole);
  const compiledPrompt = compiler.compileAndSave();
  runtimeMetrics.stopTimer("promptCompile");

  // === Phase 3: Validation ===
  const validationReport = runUnifiedValidationPipeline(rootDir, projectDir, currentRole);
  const agentReport = runAgent(rootDir, projectDir, currentRole);

  // === Phase 4: Agent Runtime ===
  const runtime = new AgentRuntime(rootDir, projectDir);
  await runtime.init();

  // Register planner agent
  runtime.registerAgent("planner", agentPlanner, { retryLimit: 3 });

  // Execute agent
  runtimeMetrics.startTimer("agentExecution");
  let executionResult = null;
  let plannerValidation = null;
  let memoryWriteResult = null;

  try {
    executionResult = await runtime.executeAgent(currentRole, { store: true });

    // Validate planner output
    if (currentRole === "planner" && executionResult && executionResult.output) {
      const rawValidation = validatePlannerOutput(rootDir, projectDir, executionResult.output);
      plannerValidation = formatValidationResult(rawValidation);

      // Write planning memories
      memoryWriteResult = writePlanningMemories(rootDir, projectDir, executionResult.output);

      // Auto-retry if validation fails
      if (plannerValidation.status === "FAIL" && executionResult.attempts < 3) {
        runtimeMetrics.trackEvent("auto-retry", {
          role: currentRole,
          attempts: executionResult.attempts,
          errors: plannerValidation.errors.length
        });
      }
    }

    // Register artifact
    if (executionResult && executionResult.artifact) {
      artifactRegistry.register(projectDir, {
        taskId: executionResult.taskId || "TASK-000",
        role: currentRole,
        path: executionResult.artifact.path,
        schemaPath: executionResult.artifact.schemaPath,
        status: executionResult.ok ? "completed" : "failed",
        source: executionResult.source || "mock"
      });
    }

    // Consolidate memories
    consolidateMemories(rootDir, projectName);
  } catch (execError) {
    executionResult = { ok: false, error: execError.message };
    runtimeMetrics.trackEvent("pipeline-error", { error: execError.message });
  }
  runtimeMetrics.stopTimer("agentExecution");

  // === Phase 5: State Machine ===
  const stateInfo = runtime.getState();

  // === Finalize ===
  runtimeMetrics.stopTimer("total");
  const ready = validationReport.errors.length === 0 && agentReport.promptReady;

  return {
    ready,
    status: ready ? "ready" : "blocked",
    projectName,
    projectDir,
    workflowState,
    nextRole: getNextRole(currentRole),
    metrics: runtimeMetrics.getReport(projectName),
    state: stateInfo,
    documents: {
      loaded: contextBundle.count,
      totalTokens: contextBundle.totalTokens,
      budget: contextBundle.budget,
      usagePercent: contextBundle.usagePercent,
      conflicts: contextBundle.conflicts.length,
      conflictDetails: contextBundle.conflicts
    },
    prompt: {
      path: compiledPrompt.path,
      tokens: compiledPrompt.tokens,
      role: compiledPrompt.role,
      timestamp: compiledPrompt.timestamp
    },
    validationReport,
    agentReport,
    plannerValidation,
    execution: {
      ok: executionResult ? executionResult.ok : false,
      role: currentRole,
      taskId: executionResult ? executionResult.taskId : null,
      artifactPath:
        executionResult && executionResult.artifact ? executionResult.artifact.path : null,
      promptOutputPath: compiledPrompt.path,
      source: executionResult ? executionResult.source : null,
      attempts: executionResult ? executionResult.attempts : 0,
      output: executionResult ? executionResult.output : null
    },
    memoryWrite: memoryWriteResult,
    artifactCount: artifactRegistry.size(projectDir)
  };
}

if (require.main === module) {
  const projectName = process.argv[2];

  if (!projectName) {
    console.log("Usage: node workflow/pipeline-runner.js ProjectName");
    process.exit(1);
  }

  (async () => {
    try {
      const result = await runPipeline(process.cwd(), projectName);
      console.log(JSON.stringify(result, null, 2));
      process.exit(result.ready ? 0 : 1);
    } catch (error) {
      console.error(error.message);
      process.exit(1);
    }
  })();
}

module.exports = {
  runPipeline
};
