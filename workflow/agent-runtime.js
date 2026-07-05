/**
 * agent-runtime.js
 * Phase 5+6+10: Modular Agent Runtime with event bus integration, automatic retry on validation failure,
 * and plugin-based agent registration. New agents can be registered without modifying pipeline-runner.js.
 */

const fs = require("fs");
const path = require("path");

const eventBus = require("./event-bus");
const { StateMachine, STATE } = require("./state-machine");
const { validatePlannerOutput } = require("./planner-validation-pipeline");
const artifactRegistry = require("./artifact-registry");
const runtimeMetrics = require("./runtime-metrics");
const PromptCompiler = require("./prompt-compiler");
const { writePlanningMemories } = require("./memory-retrieval-engine");

const DEFAULT_RETRY_LIMIT = 3;
const EVENTS = {
  TASK_CREATED: "task-created",
  TASK_UPDATED: "task-updated",
  TASK_COMPLETED: "task-completed",
  TASK_FAILED: "task-failed",
  ARTIFACT_CREATED: "artifact-created",
  VALIDATION_FAILED: "validation-failed",
  STATE_CHANGED: "state-changed",
  AGENT_STARTED: "agent-started",
  AGENT_COMPLETED: "agent-completed",
  AGENT_FAILED: "agent-failed"
};

class AgentRuntime {
  constructor(rootDir, projectDir) {
    this.rootDir = rootDir;
    this.projectDir = projectDir;
    this.projectName = path.basename(projectDir);
    this.stateMachine = new StateMachine();
    this.agents = new Map(); // name -> agent module
    this.retryLimits = new Map(); // agent name -> max retries
    runtimeMetrics.getSession(this.projectName);
    this.registered = false;
  }

  registerAgent(name, agentModule, options = {}) {
    if (typeof agentModule.execute !== "function") {
      throw new Error(`Agent "${name}" must have an execute() function`);
    }
    this.agents.set(name, {
      module: agentModule,
      options: {
        retryLimit: options.retryLimit || DEFAULT_RETRY_LIMIT,
        ...options
      }
    });
    this.retryLimits.set(name, options.retryLimit || DEFAULT_RETRY_LIMIT);
  }

  getAgent(name) {
    return this.agents.get(name) || null;
  }

  listAgents() {
    return Array.from(this.agents.keys());
  }

  async init() {
    if (this.registered) return;
    this.registered = true;

    // Subscribe to events
    eventBus.subscribe(EVENTS.TASK_CREATED, this.onTaskCreated.bind(this));
    eventBus.subscribe(EVENTS.TASK_UPDATED, this.onTaskUpdated.bind(this));
    eventBus.subscribe(EVENTS.TASK_COMPLETED, this.onTaskCompleted.bind(this));
    eventBus.subscribe(EVENTS.VALIDATION_FAILED, this.onValidationFailed.bind(this));

    // State machine transitions emit events
    this.stateMachine.onTransition(entry => {
      eventBus.publish(EVENTS.STATE_CHANGED, {
        from: entry.from,
        to: entry.to,
        timestamp: entry.timestamp,
        project: this.projectName
      });
      runtimeMetrics.increment("stateTransitions");
    });

    runtimeMetrics.trackEvent("runtime-init", { project: this.projectName });
  }

  async onTaskCreated(payload) {
    runtimeMetrics.trackEvent("task-created", payload);
  }

  async onTaskUpdated(payload) {
    runtimeMetrics.trackEvent("task-updated", payload);
  }

  async onTaskCompleted(payload) {
    runtimeMetrics.trackEvent("task-completed", payload);
    runtimeMetrics.increment("artifactCount");
  }

  async onValidationFailed(payload) {
    runtimeMetrics.increment("validationFailures");
    runtimeMetrics.trackEvent("validation-failed", payload);
  }

  async executeAgent(role, options = {}) {
    const agent = this.agents.get(role);
    if (!agent) {
      return { ok: false, error: `Unknown agent: ${role}` };
    }

    const retryLimit = options.retryLimit || agent.options.retryLimit;
    let lastError = null;

    for (let attempt = 1; attempt <= retryLimit; attempt++) {
      runtimeMetrics.trackEvent(EVENTS.AGENT_STARTED, { role, attempt });

      try {
        const result = await agent.module.execute(this.rootDir, this.projectDir, role, options);

        if (result.ok !== false) {
          // Validation
          if (role === "planner" && result.output) {
            const validation = validatePlannerOutput(this.rootDir, this.projectDir, result.output);
            if (validation.errors.length > 0) {
              runtimeMetrics.increment("validationFailures");
              await eventBus.publish(EVENTS.VALIDATION_FAILED, {
                role,
                attempt,
                errors: validation.errors,
                output: result.output
              });

              // Feed errors back to agent for retry
              if (attempt < retryLimit) {
                options.validationErrors = validation.errors;
                runtimeMetrics.increment("retryCount");
                continue;
              }
              return { ok: false, role, errors: validation.errors, attempts: attempt };
            }

            // Write planning memories on success
            writePlanningMemories(this.rootDir, this.projectDir, result.output);
          }

          // Register artifact
          if (result.artifact && result.artifact.path) {
            artifactRegistry.register(this.projectDir, {
              taskId: result.taskId || "TASK-000",
              role,
              path: result.artifact.path,
              schemaPath: result.artifact.schemaPath,
              status: "completed",
              source: result.source || "system"
            });
            await eventBus.publish(EVENTS.ARTIFACT_CREATED, {
              role,
              taskId: result.taskId,
              path: result.artifact.path
            });
          }

          await eventBus.publish(EVENTS.AGENT_COMPLETED, { role, attempt });
          return { ...result, ok: true, attempts: attempt };
        }

        lastError = result.error || "Unknown error";
        runtimeMetrics.trackEvent(EVENTS.AGENT_FAILED, { role, attempt, error: lastError });

        if (attempt < retryLimit) {
          runtimeMetrics.increment("retryCount");
        }
      } catch (error) {
        lastError = error.message;
        runtimeMetrics.trackEvent(EVENTS.AGENT_FAILED, { role, attempt, error: lastError });

        if (attempt < retryLimit) {
          runtimeMetrics.increment("retryCount");
        }
      }
    }

    await eventBus.publish(EVENTS.TASK_FAILED, { role, error: lastError });
    return { ok: false, role, error: lastError, attempts: retryLimit };
  }

  async runWorkflow(role) {
    runtimeMetrics.startTimer("planningDuration");

    // INIT → PLANNING → ARCHITECTURE → IMPLEMENTATION → TESTING → REVIEW → DONE
    const workflow = ["planner", "architect", "coder", "reviewer", "debugger"];
    const startIndex = workflow.indexOf(role);
    const sequence = workflow.slice(startIndex);

    let result = { ok: true };

    for (const currentRole of sequence) {
      const stateMap = {
        planner: STATE.PLANNING,
        architect: STATE.ARCHITECTURE,
        coder: STATE.IMPLEMENTATION,
        reviewer: STATE.REVIEW,
        debugger: STATE.IMPLEMENTATION
      };

      const targetState = stateMap[currentRole];
      const transition = this.stateMachine.transition(targetState, { artifacts: {} });

      if (!transition.success) {
        runtimeMetrics.trackEvent("workflow-blocked", {
          role: currentRole,
          reason: transition.error
        });
        return { ok: false, error: transition.error, blockedAt: currentRole };
      }

      result = await this.executeAgent(currentRole);
      if (!result.ok) {
        // Try BLOCKED transition
        this.stateMachine.transition(STATE.BLOCKED, { artifacts: {} });
        return result;
      }
    }

    // Complete
    this.stateMachine.transition(STATE.DONE, { artifacts: {} });
    runtimeMetrics.stopTimer("planningDuration");

    return {
      ok: true,
      state: this.stateMachine.toJSON(),
      metrics: runtimeMetrics.getReport(this.projectName),
      result
    };
  }

  getState() {
    return this.stateMachine.toJSON();
  }

  getMetrics() {
    return runtimeMetrics.getReport(this.projectName);
  }
}

module.exports = { AgentRuntime, EVENTS, DEFAULT_RETRY_LIMIT };
