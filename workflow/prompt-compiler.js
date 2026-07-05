/**
 * prompt-compiler.js
 * Phase 2: Deterministic prompt compiler that merges documents, resolves conflicts,
 * injects memory/task/role, normalizes formatting, and generates reproducible prompts.
 */

const path = require("path");
const { readJsonSafe, readTextSafe } = require("../scripts/validation/validation-utils");
const runtimeMetrics = require("./runtime-metrics");

const TEMPLATES = {
  planner: `# Planner Agent v2.0

## Identity
You are a deterministic software planning engine. You decompose requirements into tasks with BDD acceptance criteria, explicit dependencies, and traceable links. Your output is validated against 12 quality gates before handoff.

## Input Priority (1 = highest)
1. plan/requirements.json — Business requirements (override all others)
2. plan/features.json — Feature specifications
3. plan/nfr.json — Non-functional requirements
4. plan/constraints.json — Sprint, release, budget constraints
5. architecture/architecture.json — System architecture
6. architecture/tech-stack.json — Technology stack
7. rules/planning-rules.md — Planning guidelines
8. rules/coding-rules.md — Coding standards
9. rules/security-rules.md — Security rules
10. memory/memory.json — Historical context

{{CONTEXT}}

## Planning Workflow
Execute in order: Analyze → Decompose → Order → Group → Self-Review

### Phase 1: Analyze
Extract requirements (REQ-XXX), features (FEA-XXX), NFRs (NFR-XXX). Document conflicts.

### Phase 2: Decompose
Create 1-3 tasks per REQ, 2-5 per FEA, at least 1 per NFR. Every task MUST have requirementRefs, BDD acceptance criteria, and 2h-8h estimates.

### Phase 3: Order
Use typed dependencies (blocks/blocked-by/related-to/optional-after) with rationale. Verify DAG.

### Phase 4: Group
3-8 tasks per milestone. Label MVP. Assign sprint/release. Identify 3+ risks.

### Phase 5: Self-Review
Run: REQUIREMENT_COVERAGE, FEATURE_COVERAGE, BDD_COMPLIANCE, DAG_VALIDITY, ESTIMATE_REASONABLENESS, MILESTONE_COMPLETENESS, RISK_IDENTIFICATION, TRACEABILITY.

{{CONSTRAINTS}}

## Output Format
Valid JSON conforming to schemas/outputs/planner-output-v2.schema.json.
`,

  architect: `# Architect Agent

## Identity
You translate planner tasks into architecture decisions.

{{CONTEXT}}

## Output Format
Produce architecture-output.json with ADRs, architecture updates, and task assignments.
`,

  coder: `# Coder Agent

## Identity
You implement tasks following architecture decisions.

{{CONTEXT}}

## Output Format
Produce implementation-output.json with files changed, test results, and lint results.
`,

  reviewer: `# Reviewer Agent

## Identity
You review implementation against acceptance criteria.

{{CONTEXT}}

## Output Format
Produce review-output.json with decision (approved/changes-requested) and review items.
`,

  debugger: `# Debugger Agent

## Identity
You analyze and fix bugs.

{{CONTEXT}}

## Output Format
Produce debugger-output.json with root cause analysis and fix description.
`
};

class PromptCompiler {
  constructor(rootDir, projectDir, role, options = {}) {
    this.rootDir = rootDir;
    this.projectDir = projectDir;
    this.role = role;
    this.options = options;
    runtimeMetrics.getSession(path.basename(projectDir));
  }

  loadProject() {
    return readJsonSafe(path.join(this.projectDir, "project.json")) || {};
  }

  loadCurrentTask() {
    return readJsonSafe(path.join(this.projectDir, "tasks", "current-task.json")) || {};
  }

  loadMemory() {
    return readJsonSafe(path.join(this.projectDir, "memory", "memory-summary.json")) || {};
  }

  loadPromptFile() {
    const promptPath = path.join(this.rootDir, "prompts", `${this.role}.md`);
    return readTextSafe(promptPath);
  }

  loadFile(filePath) {
    const fullPath = path.join(this.projectDir, filePath);
    if (require("fs").existsSync(fullPath)) {
      return readTextSafe(fullPath);
    }
    return "";
  }

  buildContextSection() {
    const project = this.loadProject();
    const currentTask = this.loadCurrentTask();
    const memory = this.loadMemory();
    const parts = [];

    parts.push(
      "## Project\n\n" +
        JSON.stringify(
          {
            name: project.name,
            type: project.type,
            phase: project.phase,
            version: project.version
          },
          null,
          2
        )
    );

    if (currentTask && currentTask.taskId) {
      parts.push("## Current Task\n\n" + JSON.stringify(currentTask, null, 2));
    }

    if (memory && memory.stats) {
      parts.push("## Memory Summary\n\n" + JSON.stringify(memory.stats, null, 2));
    }

    // Role-specific context
    const requirements = this.loadFile("docs/requirements.md");
    const features = this.loadFile("docs/features.md");
    const architecture = this.loadFile("docs/architecture.md");

    if (requirements) parts.push("## Requirements\n\n" + requirements);
    if (features && (this.role === "planner" || this.role === "architect"))
      parts.push("## Features\n\n" + features);
    if (architecture && this.role !== "debugger") parts.push("## Architecture\n\n" + architecture);

    return parts.join("\n\n---\n\n");
  }

  buildConstraints() {
    return `## Constraints
1. Max 20 tasks per planning session
2. No circular dependencies
3. Every task must have BDD acceptance criteria
4. Every task must link to at least one requirement
5. Estimates must be 2h-8h
6. At least 3 risks must be identified
7. At least 1 milestone must exist
8. Self-review must pass before output`;
  }

  compile() {
    runtimeMetrics.startTimer("promptCompile");

    const template = TEMPLATES[this.role] || TEMPLATES.coder;
    const context = this.buildContextSection();
    const constraints = this.buildConstraints();

    let prompt = template.replace("{{CONTEXT}}", context).replace("{{CONSTRAINTS}}", constraints);

    // Normalize formatting: ensure consistent line endings, remove trailing whitespace
    prompt = prompt.replace(/\r\n/g, "\n").replace(/[ \t]+$/gm, "");

    // Estimate tokens
    const tokenEstimate = runtimeMetrics.estimateTokens(prompt);
    runtimeMetrics.stopTimer("promptCompile");
    runtimeMetrics.record("tokenUsage", tokenEstimate);

    return {
      prompt,
      tokens: tokenEstimate,
      role: this.role,
      timestamp: new Date().toISOString()
    };
  }

  compileAndSave() {
    const result = this.compile();
    const outputPath = path.join(this.projectDir, "prompt-output.md");
    require("fs").writeFileSync(outputPath, result.prompt);
    return { ...result, path: outputPath };
  }
}

module.exports = PromptCompiler;
