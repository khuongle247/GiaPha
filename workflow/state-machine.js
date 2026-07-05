/**
 * state-machine.js
 * Runtime state machine with defined states, allowed transitions, required artifacts, and validation rules.
 * States: INIT, PLANNING, ARCHITECTURE, IMPLEMENTATION, TESTING, REVIEW, DONE, FAILED, BLOCKED
 */

const STATE = {
  INIT: "INIT",
  PLANNING: "PLANNING",
  ARCHITECTURE: "ARCHITECTURE",
  IMPLEMENTATION: "IMPLEMENTATION",
  TESTING: "TESTING",
  REVIEW: "REVIEW",
  DONE: "DONE",
  FAILED: "FAILED",
  BLOCKED: "BLOCKED"
};

const TRANSITIONS = {
  [STATE.INIT]: [STATE.PLANNING, STATE.FAILED],
  [STATE.PLANNING]: [STATE.ARCHITECTURE, STATE.BLOCKED, STATE.FAILED, STATE.PLANNING],
  [STATE.ARCHITECTURE]: [STATE.IMPLEMENTATION, STATE.BLOCKED, STATE.FAILED, STATE.ARCHITECTURE],
  [STATE.IMPLEMENTATION]: [
    STATE.TESTING,
    STATE.REVIEW,
    STATE.BLOCKED,
    STATE.FAILED,
    STATE.IMPLEMENTATION
  ],
  [STATE.TESTING]: [STATE.REVIEW, STATE.IMPLEMENTATION, STATE.BLOCKED, STATE.FAILED, STATE.TESTING],
  [STATE.REVIEW]: [STATE.IMPLEMENTATION, STATE.DONE, STATE.BLOCKED, STATE.FAILED, STATE.REVIEW],
  [STATE.DONE]: [],
  [STATE.FAILED]: [STATE.INIT, STATE.PLANNING],
  [STATE.BLOCKED]: [STATE.PLANNING, STATE.ARCHITECTURE, STATE.IMPLEMENTATION, STATE.FAILED]
};

const REQUIRED_ARTIFACTS = {
  [STATE.PLANNING]: ["planner-output.json"],
  [STATE.ARCHITECTURE]: ["planner-output.json", "architecture-output.json"],
  [STATE.IMPLEMENTATION]: [
    "planner-output.json",
    "architecture-output.json",
    "implementation-output.json"
  ],
  [STATE.TESTING]: ["implementation-output.json", "test-output.json"],
  [STATE.REVIEW]: ["implementation-output.json", "test-output.json", "review-output.json"],
  [STATE.DONE]: ["review-output.json"]
};

const VALIDATION_RULES = {
  [STATE.PLANNING]: [
    { rule: "planner-output must have tasks", check: ctx => ctx.tasks && ctx.tasks.length > 0 },
    {
      rule: "planner-output must have milestones",
      check: ctx => ctx.milestones && ctx.milestones.length > 0
    },
    {
      rule: "planner-output must have self-review",
      check: ctx => ctx.selfReview && ctx.selfReview.passed
    }
  ],
  [STATE.ARCHITECTURE]: [
    {
      rule: "architecture must reference planner tasks",
      check: ctx => ctx.taskAssignments && ctx.taskAssignments.length > 0
    }
  ],
  [STATE.IMPLEMENTATION]: [
    {
      rule: "implementation must have files changed",
      check: ctx => ctx.filesChanged && ctx.filesChanged.length > 0
    }
  ],
  [STATE.TESTING]: [
    { rule: "tests must have results", check: ctx => ctx.testResults && ctx.testResults.total > 0 }
  ],
  [STATE.REVIEW]: [
    {
      rule: "review must have decision",
      check: ctx => ctx.decision === "approved" || ctx.decision === "changes-requested"
    }
  ]
};

class StateMachine {
  constructor() {
    this.currentState = STATE.INIT;
    this.history = [];
    this.listeners = [];
  }

  getState() {
    return this.currentState;
  }

  getStateLabel(state) {
    const labels = {
      [STATE.INIT]: "Initializing",
      [STATE.PLANNING]: "Planning",
      [STATE.ARCHITECTURE]: "Architecture Design",
      [STATE.IMPLEMENTATION]: "Implementation",
      [STATE.TESTING]: "Testing",
      [STATE.REVIEW]: "Review",
      [STATE.DONE]: "Completed",
      [STATE.FAILED]: "Failed",
      [STATE.BLOCKED]: "Blocked"
    };
    return labels[state] || state;
  }

  canTransition(from, to) {
    const allowed = TRANSITIONS[from];
    return allowed && allowed.includes(to);
  }

  getValidTransitions(state) {
    return TRANSITIONS[state] || [];
  }

  getRequiredArtifacts(state) {
    return REQUIRED_ARTIFACTS[state] || [];
  }

  getValidationRules(state) {
    return VALIDATION_RULES[state] || [];
  }

  validateTransition(from, to, context = {}) {
    if (!this.canTransition(from, to)) {
      return {
        valid: false,
        error: `Invalid transition: ${from} → ${to}. Allowed: ${(TRANSITIONS[from] || []).join(", ")}`
      };
    }

    // Check required artifacts only if context.artifacts is provided (strict mode)
    // By default, allow transitions without artifact checks for flexibility
    if (context.artifacts && Object.keys(context.artifacts).length > 0) {
      const required = this.getRequiredArtifacts(to);
      const missing = required.filter(artifact => {
        if (context.artifacts[artifact]) return false;
        return true;
      });

      if (missing.length > 0) {
        return {
          valid: false,
          error: `Missing required artifacts for ${to}: ${missing.join(", ")}`
        };
      }
    }

    // Check validation rules only if meaningful context data is provided
    const hasMeaningfulContext =
      context &&
      Object.keys(context).some(key => {
        const value = context[key];
        if (key === "artifacts") return false; // Skip artifacts object
        if (Array.isArray(value)) return value.length > 0;
        if (typeof value === "object" && value !== null) return Object.keys(value).length > 0;
        return true;
      });

    if (hasMeaningfulContext) {
      const rules = this.getValidationRules(to);
      const failed = rules.filter(rule => !rule.check(context));
      if (failed.length > 0) {
        return {
          valid: false,
          error: `Validation failed for ${to}: ${failed.map(r => r.rule).join("; ")}`
        };
      }
    }

    return { valid: true };
  }

  transition(to, context = {}) {
    const validation = this.validateTransition(this.currentState, to, context);
    if (!validation.valid) {
      return { success: false, error: validation.error, from: this.currentState, to };
    }

    const from = this.currentState;
    this.currentState = to;
    const entry = {
      from,
      to,
      timestamp: new Date().toISOString(),
      context: { ...context }
    };
    this.history.push(entry);

    // Notify listeners
    this.listeners.forEach(listener => {
      try {
        listener(entry);
      } catch (e) {
        // Don't let listener errors break the state machine
      }
    });

    return { success: true, entry };
  }

  onTransition(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  getHistory() {
    return this.history;
  }

  getLastTransition() {
    return this.history[this.history.length - 1] || null;
  }

  reset() {
    this.currentState = STATE.INIT;
    this.history = [];
  }

  toJSON() {
    return {
      currentState: this.currentState,
      stateLabel: this.getStateLabel(this.currentState),
      validTransitions: this.getValidTransitions(this.currentState),
      transitionCount: this.history.length,
      lastTransition: this.getLastTransition()
    };
  }
}

module.exports = { StateMachine, STATE, TRANSITIONS };
