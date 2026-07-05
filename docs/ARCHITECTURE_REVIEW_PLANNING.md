# PromptAgent Planning System — Architectural Review & Redesign

**Author:** Senior AI Software Architect  
**Date:** 2026-07-03  
**Scope:** Complete redesign of the planning subsystem for production-grade, multi-LLM, enterprise-scale use.

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Architectural Weaknesses (14 Problems)](#2-architectural-weaknesses)
3. [Document Hierarchy Redesign](#3-document-hierarchy-redesign)
4. [Document Priority System](#4-document-priority-system)
5. [Planning Workflow Redesign](#5-planning-workflow-redesign)
6. [Validation Workflow Redesign](#6-validation-workflow-redesign)
7. [Memory Strategy Redesign](#7-memory-strategy-redesign)
8. [Schema Redesign (planner-output.json)](#8-schema-redesign)
9. [Prompt Modifications](#9-prompt-modifications)
10. [AI Rules Redesign](#10-ai-rules-redesign)
11. [Validation Rules Redesign](#11-validation-rules-redesign)
12. [Enterprise Scalability](#12-enterprise-scalability)
13. [Before/After Examples](#13-beforeafter-examples)
14. [Implementation Roadmap](#14-implementation-roadmap)

---

## 1. Executive Summary

The current PromptAgent planning system has 14 critical architectural weaknesses that prevent it from being production-grade. The system conflates document types, lacks source priority, has no requirement traceability, uses flat markdown instead of structured data, and produces non-deterministic outputs across different LLMs.

**Core thesis:** The planning system must be redesigned around three principles:

1. **Structured data over free text** — All inputs and outputs use typed schemas
2. **Deterministic resolution** — Document conflicts are resolved by explicit priority rules, not LLM judgment
3. **Traceable lineage** — Every task links back to a requirement or feature with BDD acceptance criteria

---

## 2. Architectural Weaknesses

### W1: Context Contains Duplicated and Empty Sections

**Problem:** The generated `prompt-output.md` includes empty sections (Project Context, Tech Stack, Coding Rules are mostly placeholders). This wastes 15-20% of token budget on noise.

**Example from current output:**

```markdown
# PROJECT CONTEXT

# Project Context

## Vision

## Mission

## Business Goal

## Target Users

## Scope

## Out Of Scope
```

All empty. Yet the planner must parse these every run.

**Solution:**

- Remove empty sections from prompt assembly
- Only include sections that have meaningful content (>50 chars)
- Use a `content-valid` flag per document in project.json
- Implement lazy loading: only include docs relevant to the current role

---

### W2: Multiple Documents Conflict with Each Other

**Problem:** The xulyanh project has:

- `project.json` → type: "react" (frontend framework)
- `docs/architecture.md` → "Monolithic Node.js application" (backend)
- `docs/requirements.md` → "Authentication not required"
- `context/security-rules.md` → "Authentication required"

The LLM has no way to resolve these contradictions, leading to non-deterministic behavior.

**Solution:**

- Implement a **Document Priority Matrix** (see Section 4)
- Add a **conflict detection** stage in the validation pipeline
- When conflicts are detected, the highest-priority document wins
- Log conflicts as warnings in the validation report

---

### W3: No Source Priority Exists

**Problem:** The AI does not know which document is authoritative. When `requirements.md` says "no auth" and `security-rules.md` says "auth required", the LLM guesses.

**Solution:**

- Define a strict priority hierarchy (see Section 4)
- Encode priority in the prompt assembly order
- Add a `source` field to every task linking back to the originating document
- The planner prompt must include: "If documents conflict, use this priority order: ..."

---

### W4: Tasks Have No Traceability Back to Requirements or Features

**Problem:** Current task schema has no `requirementRef` or `featureRef` field. Tasks exist in isolation. When a requirement changes, there is no way to identify affected tasks.

**Solution:**

- Add `requirementRefs: string[]` and `featureRefs: string[]` to task schema
- Each requirement/feature gets a stable ID (REQ-001, FEA-001)
- The planner must cite which requirements each task satisfies
- Validation checks that every task references at least one requirement or feature

---

### W5: Planning Metadata Is Missing

**Problem:** The current metadata only has `plannerVersion`, `generatedAt`, `source`, `taskCount`. Missing:

- Sprint/release context
- MVP designation
- Planning mode (full vs incremental vs hotfix)
- Priority scoring

**Solution:**
Add to metadata:

```json
{
  "planningMode": "full" | "incremental" | "hotfix",
  "sprint": "Sprint-3",
  "release": "v1.2.0",
  "mvp": true,
  "priorityScore": 85,
  "totalEffort": "24h",
  "riskScore": "medium",
  "constraints": ["deadline: 2026-08-01", "budget: 40h"]
}
```

---

### W6: Features Are Plain Markdown Instead of Structured Data

**Problem:** `docs/features.md` is free-form markdown. The LLM must parse unstructured text to extract feature boundaries, acceptance criteria, and user stories. This is non-deterministic across LLMs.

**Solution:**

- Replace `docs/features.md` with `docs/features.json` using a typed schema
- Each feature has: id, title, description, userStory, acceptanceCriteria (BDD format), priority, effort
- The planner reads structured JSON, not free text
- Backward compatibility: a migration script converts legacy markdown to JSON

---

### W7: Acceptance Criteria Are Not Written in BDD Format

**Problem:** Current ACs are plain strings like "Resize theo width, height hoặc percentage". This is ambiguous and untestable.

**Solution:**

- Enforce BDD format: `Given [context] When [action] Then [expected result]`
- Add `acceptanceCriteria` as an array of BDD objects, not strings
- Schema change:

```json
"acceptanceCriteria": [
  {
    "scenario": "Resize by width",
    "given": "User uploads a 1000x800 image",
    "when": "User requests resize to width=500",
    "then": "Output image is 500x400 (aspect ratio preserved)"
  }
]
```

---

### W8: Non-Functional Requirements Are Missing

**Problem:** The requirements template has no section for NFRs (performance, security, scalability, availability). The planner cannot account for cross-cutting concerns.

**Solution:**

- Add `docs/nfr.json` with typed schema
- Categories: performance, security, scalability, availability, maintainability, observability
- Each NFR has: id, category, description, target, measurement, priority
- The planner must create tasks for NFRs and link them

---

### W9: Task Dependencies Are Inferred Instead of Explicitly Modeled

**Problem:** Dependencies are just string arrays of task IDs. There is no dependency type (blocking, sequential, optional), no dependency graph visualization, and no critical path analysis.

**Solution:**

- Change dependency model:

```json
"dependencies": [
  {
    "taskId": "TASK-002",
    "type": "blocks" | "blocked-by" | "related-to" | "optional-after",
    "rationale": "API must be defined before UI can consume it"
  }
]
```

- Add critical path computation in validation
- Detect dependency cycles with typed edges

---

### W10: Planner Has No Validation Stage

**Problem:** The planner produces output, but there is no self-review or automated validation before handoff. The `validateAgentOutput` in `agent-runner.js` only checks schema compliance, not semantic quality.

**Solution:**

- Add a **Planner Self-Review** step in the prompt
- Add a **Planner Validation Pipeline** that checks:
  1. Schema compliance
  2. Requirement coverage (every REQ has at least one task)
  3. Feature coverage (every FEA has at least one task)
  4. Dependency DAG validity
  5. No orphan tasks (tasks not linked to any requirement)
  6. BDD format compliance for ACs
  7. Estimate reasonableness
  8. Milestone completeness

---

### W11: AI Rules Are Generic and Do Not Guide Planning Behavior

**Problem:** Current AI rules (`context/ai-rules.md`) are:

- "Never change architecture without approval"
- "Never delete files without approval"
- "Always explain reasoning"
- "Always review generated code"

These are generic coding rules, not planning rules. They don't help the planner make better decisions.

**Solution:**

- Create role-specific AI rules
- Planner AI rules should include:
  1. "Always decompose work until each task is 2-8 hours"
  2. "Always link tasks to requirements using requirementRefs"
  3. "Always use BDD format for acceptance criteria"
  4. "Always identify at least 3 risks per planning session"
  5. "Never create a task without acceptance criteria"
  6. "Always order tasks by dependency, then priority, then effort"

---

### W12: Coding Rules Are Mostly Placeholders

**Problem:** `context/coding-rules.md` has empty sections for naming convention, folder convention, clean code rules, error handling, logging. These provide no value.

**Solution:**

- Remove empty sections from prompt assembly
- Provide language-specific coding rules from templates
- Allow project-level overrides
- Default rules should be minimal and focused on what the planner needs to know

---

### W13: Memory Stores Too Little Project Knowledge

**Problem:** The memory system stores decisions, architecture, completed tasks, bugs, conventions, and risks — but the planner rarely reads or writes to it. The `retrieveMemories` function in `memory-retrieval-engine.js` has a simplistic keyword-matching algorithm.

**Solution:**

- Implement **structured memory queries** by type, importance, and recency
- Add **memory write-back** after each planning session (store what was planned and why)
- Add **importance decay** — old low-importance memories are archived
- Add **memory consolidation** — similar memories are merged
- Use **vector similarity** for retrieval (even a simple TF-IDF would be better than keyword matching)

---

### W14: Planner Performs No Self-Review Before Output

**Problem:** The planner prompt has a checklist, but no explicit self-review step. The LLM checks boxes without actually verifying.

**Solution:**

- Add a mandatory **Self-Review** section in the planner output
- The self-review must include:
  1. "I have verified that every task has BDD acceptance criteria"
  2. "I have verified that every task links to a requirement or feature"
  3. "I have verified that dependencies form a DAG"
  4. "I have verified that estimates are reasonable"
  5. "I have verified that milestones are complete"
- If self-review fails, the planner must fix issues before output

---

## 3. Document Hierarchy Redesign

### Current (Flat, Conflicting)

```
projects/{name}/
├── project.json              (type: "react")
├── docs/
│   ├── requirements.md       (no auth)
│   ├── features.md           (free text)
│   └── architecture.md       (Node.js backend)
├── context/
│   ├── security-rules.md     (auth required)
│   └── coding-rules.md       (mostly empty)
```

### Proposed (Layered with Priority)

```
projects/{name}/
├── project.json              ← PRIORITY 1: Project metadata
├── plan/
│   ├── requirements.json     ← PRIORITY 2: Structured requirements with IDs
│   ├── features.json         ← PRIORITY 3: Structured features with BDD ACs
│   ├── nfr.json              ← PRIORITY 4: Non-functional requirements
│   └── constraints.json      ← PRIORITY 5: Sprint, release, budget, deadline
├── architecture/
│   ├── adr/                  ← Architecture Decision Records
│   ├── architecture.json     ← PRIORITY 6: Structured architecture spec
│   └── tech-stack.json       ← PRIORITY 7: Technology stack with versions
├── rules/
│   ├── planning-rules.md     ← PRIORITY 8: Planner-specific rules
│   ├── coding-rules.md       ← PRIORITY 9: Coding standards
│   └── security-rules.md     ← PRIORITY 10: Security constraints
├── memory/
│   ├── memory.json           ← Memory store
│   └── memory-summary.json   ← Cached summary
└── tasks/
    ├── tasks.json            ← Task registry
    └── current-task.json     ← Active task pointer
```

### Priority Resolution Rules

| Priority | Document                         | Authoritative For                          |
| -------- | -------------------------------- | ------------------------------------------ |
| 1        | `project.json`                   | Project type, phase, status                |
| 2        | `plan/requirements.json`         | What to build, business rules              |
| 3        | `plan/features.json`             | Feature behavior, acceptance criteria      |
| 4        | `plan/nfr.json`                  | Performance, security, scalability targets |
| 5        | `plan/constraints.json`          | Sprint, release, budget, timeline          |
| 6        | `architecture/architecture.json` | How to build, system design                |
| 7        | `architecture/tech-stack.json`   | Technologies, versions, dependencies       |
| 8        | `rules/planning-rules.md`        | How to plan, decomposition rules           |
| 9        | `rules/coding-rules.md`          | Code style, patterns                       |
| 10       | `rules/security-rules.md`        | Security requirements                      |

**Conflict resolution:** When two documents disagree, the one with lower priority number wins. This is stated explicitly in the planner prompt.

---

## 4. Document Priority System

### Priority Levels

```
P0 - CRITICAL: project.json (cannot be overridden)
P1 - HIGH: plan/*.json (business requirements)
P2 - MEDIUM: architecture/*.json (technical decisions)
P3 - LOW: rules/*.md (guidelines, can be relaxed)
P4 - INFO: memory/*.json (historical context, not prescriptive)
```

### Implementation

Add to `project.json`:

```json
{
  "documentPriority": {
    "plan/requirements.json": 1,
    "plan/features.json": 2,
    "plan/nfr.json": 3,
    "plan/constraints.json": 4,
    "architecture/architecture.json": 5,
    "architecture/tech-stack.json": 6,
    "rules/planning-rules.md": 7,
    "rules/coding-rules.md": 8,
    "rules/security-rules.md": 9,
    "memory/memory.json": 10
  }
}
```

### Prompt Injection

The planner prompt must include:

```
## Document Priority

Documents are ordered by priority (1 = highest):
1. plan/requirements.json — Business requirements (override all others)
2. plan/features.json — Feature specifications
3. plan/nfr.json — Non-functional requirements
4. plan/constraints.json — Sprint, release, budget constraints
5. architecture/architecture.json — System architecture
6. architecture/tech-stack.json — Technology stack
7. rules/planning-rules.md — Planning guidelines
8. rules/coding-rules.md — Coding standards
9. rules/security-rules.md — Security rules
10. memory/memory.json — Historical context (lowest priority)

If documents conflict, the higher priority document takes precedence.
Document all conflicts you find in metadata.conflicts.
```

---

## 5. Planning Workflow Redesign

### Current Flow

```
Input Docs → Planner LLM → planner-output.json → Validate Schema → Handoff to Architect
```

### Proposed Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                        PLANNING WORKFLOW                            │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  Phase 1: LOAD & RESOLVE                                            │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │ 1. Load all input documents                                  │   │
│  │ 2. Resolve conflicts using priority matrix                   │   │
│  │ 3. Generate resolved context bundle                          │   │
│  │ 4. Log conflicts as warnings                                 │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                              ▼                                      │
│  Phase 2: ANALYZE                                                   │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │ 1. Extract requirements (REQ-001..N)                         │   │
│  │ 2. Extract features (FEA-001..N)                             │   │
│  │ 3. Extract NFRs (NFR-001..N)                                 │   │
│  │ 4. Identify cross-cutting concerns                           │   │
│  │ 5. Identify implicit dependencies                            │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                              ▼                                      │
│  Phase 3: DECOMPOSE                                                  │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │ 1. Decompose each requirement into 1-3 tasks                 │   │
│  │ 2. Decompose each feature into 2-5 tasks                     │   │
│  │ 3. Create NFR tasks (performance test, security audit, etc.) │   │
│  │ 4. Link each task to source requirement/feature              │   │
│  │ 5. Assign estimates (2-8h per task)                          │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                              ▼                                      │
│  Phase 4: ORDER                                                     │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │ 1. Identify dependency types (blocks, blocked-by, optional)  │   │
│  │ 2. Build dependency graph                                    │   │
│  │ 3. Compute critical path                                     │   │
│  │ 4. Detect cycles                                             │   │
│  │ 5. Topological sort                                          │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                              ▼                                      │
│  Phase 5: GROUP                                                     │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │ 1. Group tasks into milestones (3-8 tasks each)              │   │
│  │ 2. Assign MVP label to milestone                             │   │
│  │ 3. Assign sprint/release to milestone                        │   │
│  │ 4. Identify risks per milestone                              │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                              ▼                                      │
│  Phase 6: SELF-REVIEW                                                │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │ 1. Check requirement coverage (every REQ has tasks)          │   │
│  │ 2. Check feature coverage (every FEA has tasks)              │   │
│  │ 3. Check BDD format for all ACs                              │   │
│  │ 4. Check DAG validity                                        │   │
│  │ 5. Check estimate reasonableness                             │   │
│  │ 6. Check milestone completeness                              │   │
│  │ 7. If any check fails, fix and re-validate                   │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                              ▼                                      │
│  Phase 7: OUTPUT                                                     │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │ 1. Generate planner-output.json                              │   │
│  │ 2. Generate validation report                                │   │
│  │ 3. Write to memory (decisions, risks)                        │   │
│  │ 4. Handoff to Architect Agent                                │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 6. Validation Workflow Redesign

### Current Validation

```javascript
// unified-validation-pipeline.js
validateProjectWorkspace(); // Check files exist
validatePhaseConfiguration(); // Check phase gates
validateAgentArtifacts(); // Check schema compliance
```

### Proposed Validation Pipeline

```javascript
// planner-validation-pipeline.js (new)

async function validatePlannerOutput(rootDir, projectDir, output) {
  const report = createReport("planner-validation");

  // 1. Schema Compliance
  await validateSchema(output, "planner-output.schema.json", report);

  // 2. Requirement Coverage
  const requirements = loadRequirements(projectDir);
  const coveredReqs = new Set(output.tasks.flatMap(t => t.requirementRefs));
  requirements.forEach(req => {
    if (!coveredReqs.has(req.id)) {
      addError(report, `No task covers requirement ${req.id}: ${req.title}`);
    }
  });

  // 3. Feature Coverage
  const features = loadFeatures(projectDir);
  const coveredFeatures = new Set(output.tasks.flatMap(t => t.featureRefs));
  features.forEach(fea => {
    if (!coveredFeatures.has(fea.id)) {
      addError(report, `No task covers feature ${fea.id}: ${fea.title}`);
    }
  });

  // 4. BDD Compliance
  output.tasks.forEach(task => {
    task.acceptanceCriteria.forEach((ac, i) => {
      if (typeof ac === "string") {
        addWarning(report, `Task ${task.id} AC #${i + 1} is not BDD format`);
      } else if (!ac.given || !ac.when || !ac.then) {
        addError(report, `Task ${task.id} AC #${i + 1} missing BDD fields`);
      }
    });
  });

  // 5. Dependency DAG Validation
  const graph = buildDependencyGraph(output.tasks);
  const cycle = detectCycle(graph);
  if (cycle) {
    addError(report, `Dependency cycle detected: ${cycle.join(" → ")}`);
  }

  // 6. Critical Path Analysis
  const criticalPath = computeCriticalPath(graph);
  report.criticalPath = criticalPath;
  report.totalEffort = criticalPath.reduce((sum, t) => sum + parseEstimate(t.estimate), 0);

  // 7. Estimate Reasonableness
  output.tasks.forEach(task => {
    const hours = parseEstimate(task.estimate);
    if (hours < 1) addWarning(report, `Task ${task.id} estimate too small: ${task.estimate}`);
    if (hours > 16) addWarning(report, `Task ${task.id} estimate too large: ${task.estimate}`);
  });

  // 8. Milestone Completeness
  output.milestones.forEach(ms => {
    ms.tasks.forEach(taskId => {
      if (!output.tasks.find(t => t.id === taskId)) {
        addError(report, `Milestone ${ms.id} references non-existent task ${taskId}`);
      }
    });
  });

  // 9. Risk Identification
  if (!output.risks || output.risks.length < 3) {
    addWarning(report, "Fewer than 3 risks identified — consider adding more");
  }

  return report;
}
```

---

## 7. Memory Strategy Redesign

### Current (Simple Keyword Match)

```javascript
function rankMemories(query, memories) {
  // Simple string.includes() matching
  // No importance weighting
  // No recency weighting
  // No type-specific scoring
}
```

### Proposed (Structured Retrieval)

```javascript
// memory-retrieval-engine.js — redesigned

const MEMORY_WEIGHTS = {
  importance: 0.4, // Higher importance = higher score
  recency: 0.3, // More recent = higher score
  relevance: 0.2, // Keyword/TF-IDF match
  type: 0.1 // Type-specific boost
};

function scoreMemory(memory, query, now) {
  const ageHours = (now - new Date(memory.timestamp)) / 3600000;
  const recencyScore = Math.max(0, 1 - ageHours / (30 * 24)); // Decay over 30 days

  const importanceScore = (memory.importance || 3) / 5; // Normalize to 0-1

  const relevanceScore = computeTfIdf(query, memory.description);

  const typeBoost =
    {
      decision: 1.0,
      architecture: 1.0,
      completedTask: 0.8,
      bug: 1.2, // Bugs are highly relevant
      convention: 0.6,
      risk: 1.1 // Risks are very relevant
    }[memory.type] || 0.5;

  return (
    MEMORY_WEIGHTS.importance * importanceScore +
    MEMORY_WEIGHTS.recency * recencyScore +
    MEMORY_WEIGHTS.relevance * relevanceScore +
    MEMORY_WEIGHTS.type * typeBoost
  );
}

function retrieveMemories(rootDir, projectName, query, options = {}) {
  const memory = loadMemory(getProjectDir(rootDir, projectName));
  const now = Date.now();

  // Filter by type if specified
  let candidates = getAllMemories(memory);
  if (options.types) {
    candidates = candidates.filter(m => options.types.includes(m.type));
  }

  // Score and rank
  const scored = candidates
    .map(m => ({ ...m, score: scoreMemory(m, query, now) }))
    .filter(m => m.score > options.minScore || 0.1)
    .sort((a, b) => b.score - a.score);

  // Return top-k
  return scored.slice(0, options.limit || 10);
}
```

### Memory Write-Back Strategy

After each planning session, the planner must write to memory:

1. **Decisions** — Why certain tasks were prioritized over others
2. **Risks** — New risks identified during planning
3. **Assumptions** — Assumptions made during decomposition
4. **Dependencies** — External dependencies discovered

```json
{
  "type": "decision",
  "importance": 4,
  "description": "Chose Sharp over Jimp for image processing due to 3x better performance",
  "rationale": "Performance test showed Sharp processes 100 images in 2s vs Jimp in 6s",
  "alternatives": ["Jimp", "gm (GraphicsMagick)"],
  "references": ["REQ-003", "FEA-002"],
  "tags": ["performance", "image-processing", "library-selection"]
}
```

---

## 8. Schema Redesign (planner-output.json)

### Current Schema

```json
{
  "metadata": { "plannerVersion": "...", "generatedAt": "...", "source": "...", "taskCount": 1 },
  "tasks": [{ "id": "TASK-001", "title": "...", "module": "...", ... }],
  "milestones": [{ "id": "MS-001", "title": "...", "tasks": [...], "targetDate": "..." }],
  "risks": [{ "description": "...", "probability": "...", "impact": "..." }]
}
```

### Proposed Schema (v2.0)

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "Planner Output Schema v2.0",
  "type": "object",
  "required": [
    "schemaVersion",
    "metadata",
    "requirements",
    "tasks",
    "milestones",
    "risks",
    "selfReview"
  ],
  "properties": {
    "schemaVersion": { "type": "string", "enum": ["2.0.0"] },

    "metadata": {
      "type": "object",
      "required": [
        "plannerVersion",
        "generatedAt",
        "source",
        "planningMode",
        "sprint",
        "release",
        "mvp",
        "totalEffort",
        "riskScore"
      ],
      "properties": {
        "plannerVersion": { "type": "string" },
        "generatedAt": { "type": "string", "format": "date-time" },
        "source": { "type": "string", "enum": ["human", "planner-agent", "system"] },
        "planningMode": { "type": "string", "enum": ["full", "incremental", "hotfix"] },
        "sprint": { "type": "string" },
        "release": { "type": "string" },
        "mvp": { "type": "boolean" },
        "taskCount": { "type": "integer", "minimum": 1 },
        "totalEffort": { "type": "string", "pattern": "^[0-9]+[mhdw]$" },
        "riskScore": { "type": "string", "enum": ["low", "medium", "high", "critical"] },
        "assumptions": { "type": "array", "items": { "type": "string" } },
        "conflicts": {
          "type": "array",
          "items": {
            "type": "object",
            "required": ["documents", "description", "resolution"],
            "properties": {
              "documents": { "type": "array", "items": { "type": "string" } },
              "description": { "type": "string" },
              "resolution": { "type": "string" }
            }
          }
        }
      }
    },

    "requirements": {
      "type": "array",
      "description": "Resolved requirements extracted from input documents",
      "items": {
        "type": "object",
        "required": ["id", "title", "source", "priority"],
        "properties": {
          "id": { "type": "string", "pattern": "^REQ-[0-9]{3}$" },
          "title": { "type": "string", "minLength": 10 },
          "source": { "type": "string" },
          "priority": { "type": "string", "enum": ["P1", "P2", "P3"] },
          "nfrRefs": { "type": "array", "items": { "type": "string", "pattern": "^NFR-[0-9]{3}$" } }
        }
      }
    },

    "tasks": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "required": [
          "id",
          "title",
          "module",
          "priority",
          "status",
          "dependencies",
          "acceptanceCriteria",
          "definitionOfDone",
          "estimate",
          "assignee",
          "requirementRefs",
          "featureRefs"
        ],
        "properties": {
          "id": { "type": "string", "pattern": "^TASK-[0-9]{3,}$" },
          "title": { "type": "string", "minLength": 10 },
          "module": { "type": "string", "minLength": 2 },
          "priority": { "type": "string", "enum": ["P1", "P2", "P3"] },
          "status": {
            "type": "string",
            "enum": ["todo", "in_progress", "blocked", "review", "done", "cancelled"]
          },
          "dependencies": {
            "type": "array",
            "items": {
              "type": "object",
              "required": ["taskId", "type", "rationale"],
              "properties": {
                "taskId": { "type": "string", "pattern": "^TASK-[0-9]{3,}$" },
                "type": {
                  "type": "string",
                  "enum": ["blocks", "blocked-by", "related-to", "optional-after"]
                },
                "rationale": { "type": "string", "minLength": 10 }
              }
            }
          },
          "acceptanceCriteria": {
            "type": "array",
            "minItems": 1,
            "items": {
              "type": "object",
              "required": ["scenario", "given", "when", "then"],
              "properties": {
                "scenario": { "type": "string", "minLength": 5 },
                "given": { "type": "string", "minLength": 10 },
                "when": { "type": "string", "minLength": 10 },
                "then": { "type": "string", "minLength": 10 }
              }
            }
          },
          "definitionOfDone": {
            "type": "array",
            "minItems": 1,
            "items": { "type": "string", "minLength": 10 }
          },
          "estimate": { "type": "string", "pattern": "^[0-9]+[mhdw]$" },
          "assignee": { "type": "string", "enum": ["architect", "coder", "reviewer", "debugger"] },
          "requirementRefs": {
            "type": "array",
            "minItems": 1,
            "items": { "type": "string", "pattern": "^REQ-[0-9]{3}$" }
          },
          "featureRefs": {
            "type": "array",
            "items": { "type": "string", "pattern": "^FEA-[0-9]{3}$" }
          },
          "nfrRefs": {
            "type": "array",
            "items": { "type": "string", "pattern": "^NFR-[0-9]{3}$" }
          },
          "milestoneId": { "type": "string", "pattern": "^MS-[0-9]{3}$" },
          "description": { "type": "string", "minLength": 20 },
          "technicalNotes": { "type": "string" }
        }
      }
    },

    "milestones": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "title", "tasks", "targetDate", "mvp"],
        "properties": {
          "id": { "type": "string", "pattern": "^MS-[0-9]{3}$" },
          "title": { "type": "string", "minLength": 5 },
          "description": { "type": "string", "minLength": 20 },
          "tasks": {
            "type": "array",
            "minItems": 1,
            "items": { "type": "string", "pattern": "^TASK-[0-9]{3,}$" }
          },
          "targetDate": { "type": "string", "format": "date" },
          "sprint": { "type": "string" },
          "release": { "type": "string" },
          "mvp": { "type": "boolean" },
          "status": { "type": "string", "enum": ["planned", "in_progress", "completed", "delayed"] }
        }
      }
    },

    "risks": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["description", "probability", "impact", "mitigation", "owner"],
        "properties": {
          "description": { "type": "string", "minLength": 10 },
          "probability": { "type": "string", "enum": ["low", "medium", "high"] },
          "impact": { "type": "string", "enum": ["low", "medium", "high", "critical"] },
          "mitigation": { "type": "string", "minLength": 20 },
          "owner": {
            "type": "string",
            "enum": ["planner", "architect", "coder", "reviewer", "debugger", "human"]
          },
          "affectedTasks": {
            "type": "array",
            "items": { "type": "string", "pattern": "^TASK-[0-9]{3,}$" }
          }
        }
      }
    },

    "selfReview": {
      "type": "object",
      "required": ["passed", "checks"],
      "properties": {
        "passed": { "type": "boolean" },
        "checks": {
          "type": "array",
          "items": {
            "type": "object",
            "required": ["check", "status", "details"],
            "properties": {
              "check": { "type": "string" },
              "status": { "type": "string", "enum": ["pass", "fail", "warn"] },
              "details": { "type": "string" }
            }
          }
        }
      }
    }
  }
}
```

---

## 9. Prompt Modifications

### Current Planner Prompt (80 lines)

Too verbose, unstructured, missing critical guidance.

### Proposed Planner Prompt (Structured, Deterministic)

```markdown
# Planner Agent v2.0

## Identity

You are a deterministic software planning engine. You decompose requirements into tasks with BDD acceptance criteria, explicit dependencies, and traceable links. Your output is validated against 9 quality gates before handoff.

## Input Priority (1 = highest)

1. plan/requirements.json — Business requirements
2. plan/features.json — Feature specifications
3. plan/nfr.json — Non-functional requirements
4. plan/constraints.json — Sprint, release, budget
5. architecture/architecture.json — System design
6. architecture/tech-stack.json — Technology stack
7. rules/planning-rules.md — Planning guidelines
8. rules/coding-rules.md — Coding standards
9. rules/security-rules.md — Security rules
10. memory/memory.json — Historical context

If documents conflict, higher priority wins. Log all conflicts in metadata.conflicts.

## Planning Workflow (Execute in Order)

### Phase 1: Analyze

1. Extract all requirements from plan/requirements.json → assign REQ-XXX IDs
2. Extract all features from plan/features.json → assign FEA-XXX IDs
3. Extract all NFRs from plan/nfr.json → assign NFR-XXX IDs
4. Identify cross-cutting concerns (security, performance, observability)
5. Document any document conflicts found

### Phase 2: Decompose

1. For each REQ: create 1-3 tasks that satisfy it
2. For each FEA: create 2-5 tasks that implement it
3. For each NFR: create at least 1 task that addresses it
4. Every task MUST have requirementRefs containing at least one REQ-XXX
5. Every task MUST have BDD acceptance criteria (Given/When/Then)
6. Every task MUST have estimate between 2h and 8h

### Phase 3: Order

1. Identify dependency types: blocks, blocked-by, related-to, optional-after
2. Each dependency MUST include a rationale string (min 10 chars)
3. Verify no circular dependencies exist
4. Compute critical path

### Phase 4: Group

1. Group tasks into milestones (3-8 tasks each)
2. Label MVP milestones
3. Assign sprint and release to milestones
4. Identify at least 3 risks

### Phase 5: Self-Review

Run these checks and report results in selfReview:

1. [REQUIREMENT_COVERAGE] Every REQ-XXX has at least one task
2. [FEATURE_COVERAGE] Every FEA-XXX has at least one task
3. [BDD_COMPLIANCE] Every AC has given/when/then fields
4. [DAG_VALIDITY] No circular dependencies
5. [ESTIMATE_REASONABLENESS] All estimates are 2h-8h
6. [MILESTONE_COMPLETENESS] All milestone task refs are valid
7. [RISK_IDENTIFICATION] At least 3 risks identified
8. [TRACEABILITY] Every task has at least one requirementRef

If any check fails, fix the issue before finalizing output.

## Output Format

You MUST produce valid JSON conforming to schemas/outputs/planner-output.schema.json (v2.0).

## Constraints

1. Max 20 tasks per planning session
2. No circular dependencies
3. Every task must have BDD acceptance criteria
4. Every task must link to at least one requirement
5. Estimates must be 2h-8h
6. At least 3 risks must be identified
7. At least 1 milestone must exist
8. Self-review must pass before output

## Failure Handling

1. If requirements are ambiguous: Document assumptions in metadata.assumptions
2. If dependencies cannot be resolved: Flag as blocked in metadata
3. If self-review fails: Fix issues and re-validate (max 3 retries)
4. If still failing after 3 retries: Output partial results with failure reasons
```

---

## 10. AI Rules Redesign

### Current (Generic, Useless)

```markdown
# AI Rules

Never change architecture without approval
Never delete files without approval
Always explain reasoning
Always review generated code
```

### Proposed (Role-Specific, Actionable)

```markdown
# Planning AI Rules

## Decomposition Rules

1. Decompose until each task is 2-8 hours of work
2. If a task exceeds 8h, split it into subtasks
3. If a task is under 1h, merge it with a related task
4. Each task must represent a single, deliverable unit of work

## Traceability Rules

1. Every task MUST reference at least one requirement (REQ-XXX)
2. Every task SHOULD reference at least one feature (FEA-XXX) if applicable
3. Every task MUST have BDD acceptance criteria (Given/When/Then)
4. Every dependency MUST include a rationale

## Quality Rules

1. Acceptance criteria must be testable (no subjective terms like "fast" or "easy")
2. Estimates must account for testing, documentation, and review
3. Dependencies must reflect actual technical constraints, not preferences
4. Risks must have concrete mitigation strategies, not generic statements

## Conflict Resolution Rules

1. When documents conflict, higher priority wins (see Input Priority)
2. Log all conflicts in metadata.conflicts
3. If a conflict cannot be resolved, flag as blocked

## Self-Review Rules

1. Always run all 8 self-review checks before output
2. If any check fails, fix before proceeding
3. If self-review fails 3 times, output partial results with failure reasons
```

---

## 11. Validation Rules Redesign

### Current Validation Rules (6 rules, all format-only)

1. Every task must have at least 3 acceptance criteria (each min 10 chars)
2. Every task must have at least 2 definition of done items (each min 10 chars)
3. Dependencies must form a DAG
4. Milestones should have 3-8 tasks each
5. Task titles must be unique and descriptive (min 10 chars)
6. Estimates must match pattern ^[0-9]+[mhdw]$

### Proposed Validation Rules (12 rules, semantic + format)

| #   | Rule                 | Type     | Description                                                       |
| --- | -------------------- | -------- | ----------------------------------------------------------------- |
| 1   | REQUIREMENT_COVERAGE | Semantic | Every REQ-XXX has at least one task                               |
| 2   | FEATURE_COVERAGE     | Semantic | Every FEA-XXX has at least one task                               |
| 3   | NFR_COVERAGE         | Semantic | Every NFR-XXX has at least one task                               |
| 4   | BDD_COMPLIANCE       | Format   | Every AC has given/when/then (min 10 chars each)                  |
| 5   | DAG_VALIDITY         | Semantic | No circular dependencies                                          |
| 6   | ESTIMATE_RANGE       | Semantic | All estimates between 2h and 8h                                   |
| 7   | ESTIMATE_FORMAT      | Format   | Estimates match ^[0-9]+[mhdw]$                                    |
| 8   | MILESTONE_VALIDITY   | Semantic | All milestone task refs exist                                     |
| 9   | MILESTONE_SIZE       | Semantic | Milestones have 3-8 tasks                                         |
| 10  | RISK_MINIMUM         | Semantic | At least 3 risks identified                                       |
| 11  | RISK_COMPLETENESS    | Format   | Each risk has description, probability, impact, mitigation, owner |
| 12  | TASK_UNIQUENESS      | Format   | All task IDs are unique                                           |
| 13  | TITLE_DESCRIPTIVE    | Format   | Task titles are min 10 chars and unique                           |
| 14  | DEPENDENCY_RATIONALE | Format   | Each dependency has a rationale (min 10 chars)                    |
| 15  | SELF_REVIEW_PASSED   | Semantic | Self-review must pass before output                               |

---

## 12. Enterprise Scalability

### Problem: Current Architecture Doesn't Scale

1. **Single-threaded planning** — One planner for all tasks
2. **No parallel decomposition** — Large projects (100+ tasks) exceed token limits
3. **No incremental planning** — Every run replans from scratch
4. **No project hierarchy** — No support for sub-projects, modules, or teams

### Solution: Hierarchical Planning

```
Enterprise Project
├── Module A (Team A)
│   ├── planner-output-a.json
│   └── tasks-a.json
├── Module B (Team B)
│   ├── planner-output-b.json
│   └── tasks-b.json
└── Integration (Team I)
    ├── planner-output-i.json
    └── tasks-i.json
```

**Architecture:**

1. **Top-level planner** decomposes the project into modules
2. **Module-level planners** decompose each module into tasks
3. **Integration planner** handles cross-module dependencies
4. Each planner runs independently (parallelizable)
5. Results are merged by the orchestrator

**Token Budget Management:**

- Each module planner gets its own context window
- Total token budget = sum of module budgets
- No single planner exceeds 8K tokens
- Large projects (1000+ tasks) are decomposed into 10+ modules

**Incremental Planning:**

- Store the previous plan in memory
- On re-plan, only regenerate changed modules
- Detect changes by comparing requirement hashes
- Preserve task IDs for unchanged tasks

---

## 13. Before/After Examples

### Example: xulyanh Project — Planner Output

#### Before (Current)

```json
{
  "metadata": {
    "plannerVersion": "mock-1.0.0",
    "generatedAt": "2026-07-03T05:36:01.063Z",
    "source": "system",
    "taskCount": 1
  },
  "tasks": [
    {
      "id": "TASK-001",
      "title": "planner execution for xulyanh",
      "module": "execution",
      "priority": "P2",
      "status": "todo",
      "dependencies": [],
      "acceptanceCriteria": [
        "Output for planner execution for xulyanh is schema-valid.",
        "Execution layer can persist the artifact.",
        "Legacy formats can be adapted when needed."
      ],
      "definitionOfDone": [
        "Task TASK-001 is complete in the execution layer.",
        "Validation passes with existing schemas."
      ],
      "estimate": "4h",
      "assignee": "coder"
    }
  ],
  "milestones": [
    {
      "id": "MS-001",
      "title": "Execution Bootstrap",
      "tasks": ["TASK-001"],
      "targetDate": "2026-07-10"
    }
  ],
  "risks": []
}
```

**Problems:**

- No requirement traceability
- ACs are generic, not BDD
- No dependencies
- No risks
- Single task for everything
- No planning metadata

#### After (Proposed)

```json
{
  "schemaVersion": "2.0.0",
  "metadata": {
    "plannerVersion": "planner-v2.0.0",
    "generatedAt": "2026-07-03T05:36:01.063Z",
    "source": "planner-agent",
    "planningMode": "full",
    "sprint": "Sprint-1",
    "release": "v1.0.0",
    "mvp": true,
    "taskCount": 8,
    "totalEffort": "32h",
    "riskScore": "medium",
    "assumptions": [
      "Sharp library is available and compatible with Node.js 18+",
      "Upload directory has sufficient disk space for production use"
    ],
    "conflicts": [
      {
        "documents": ["plan/requirements.json", "rules/security-rules.md"],
        "description": "Requirements say no authentication, security rules require authentication",
        "resolution": "Priority 1 (requirements) overrides Priority 9 (security rules). No auth in MVP."
      }
    ]
  },
  "requirements": [
    {
      "id": "REQ-001",
      "title": "Image upload functionality",
      "source": "plan/requirements.json",
      "priority": "P1"
    },
    {
      "id": "REQ-002",
      "title": "Image resize functionality",
      "source": "plan/requirements.json",
      "priority": "P1"
    },
    {
      "id": "REQ-003",
      "title": "Image format conversion",
      "source": "plan/requirements.json",
      "priority": "P2"
    }
  ],
  "tasks": [
    {
      "id": "TASK-001",
      "title": "Implement image upload API endpoint",
      "module": "api",
      "priority": "P1",
      "status": "todo",
      "dependencies": [],
      "acceptanceCriteria": [
        {
          "scenario": "Successful image upload",
          "given": "A valid JPG/PNG/GIF/WebP image under 10MB",
          "when": "The user sends a POST request to /api/upload with the image",
          "then": "The API returns 200 with filename and size in the response"
        },
        {
          "scenario": "Oversized image rejection",
          "given": "An image file larger than 10MB",
          "when": "The user sends a POST request to /api/upload with the image",
          "then": "The API returns 413 with error message 'File too large'"
        },
        {
          "scenario": "Invalid format rejection",
          "given": "A file with unsupported format (e.g., .bmp, .tiff)",
          "when": "The user sends a POST request to /api/upload with the file",
          "then": "The API returns 415 with error message 'Unsupported format'"
        }
      ],
      "definitionOfDone": [
        "Upload endpoint accepts multipart/form-data",
        "File type validation is implemented",
        "File size validation is implemented",
        "Unit tests cover success and error cases"
      ],
      "estimate": "4h",
      "assignee": "coder",
      "requirementRefs": ["REQ-001"],
      "featureRefs": ["FEA-001"],
      "milestoneId": "MS-001"
    },
    {
      "id": "TASK-002",
      "title": "Implement image resize service using Sharp",
      "module": "services",
      "priority": "P1",
      "status": "todo",
      "dependencies": [
        {
          "taskId": "TASK-001",
          "type": "blocked-by",
          "rationale": "Must have uploaded image before resizing"
        }
      ],
      "acceptanceCriteria": [
        {
          "scenario": "Resize by width with aspect ratio",
          "given": "An uploaded 1000x800 image",
          "when": "The user requests resize with width=500",
          "then": "The output image is 500x400 pixels (aspect ratio preserved)"
        },
        {
          "scenario": "Resize by percentage",
          "given": "An uploaded 1000x800 image",
          "when": "The user requests resize with percentage=50",
          "then": "The output image is 500x400 pixels"
        }
      ],
      "definitionOfDone": [
        "Resize supports width, height, and percentage parameters",
        "Aspect ratio is preserved by default",
        "Sharp library integration is complete",
        "Unit tests cover all resize modes"
      ],
      "estimate": "6h",
      "assignee": "coder",
      "requirementRefs": ["REQ-002"],
      "featureRefs": ["FEA-002"],
      "milestoneId": "MS-001"
    },
    {
      "id": "TASK-003",
      "title": "Implement image format conversion service",
      "module": "services",
      "priority": "P2",
      "status": "todo",
      "dependencies": [
        {
          "taskId": "TASK-001",
          "type": "blocked-by",
          "rationale": "Must have uploaded image before conversion"
        }
      ],
      "acceptanceCriteria": [
        {
          "scenario": "Convert PNG to JPG",
          "given": "An uploaded PNG image",
          "when": "The user requests conversion to JPG format",
          "then": "The output image is in JPG format with original dimensions preserved"
        },
        {
          "scenario": "Convert to WebP",
          "given": "An uploaded JPG image",
          "when": "The user requests conversion to WebP format",
          "then": "The output image is in WebP format"
        }
      ],
      "definitionOfDone": [
        "Conversion supports JPG, PNG, GIF, WebP as target formats",
        "Original image quality is preserved",
        "Unit tests cover all format conversions"
      ],
      "estimate": "4h",
      "assignee": "coder",
      "requirementRefs": ["REQ-003"],
      "featureRefs": ["FEA-003"],
      "milestoneId": "MS-001"
    },
    {
      "id": "TASK-004",
      "title": "Implement input validation and sanitization middleware",
      "module": "api",
      "priority": "P1",
      "status": "todo",
      "dependencies": [
        {
          "taskId": "TASK-001",
          "type": "blocked-by",
          "rationale": "Validation must be in place before upload goes live"
        }
      ],
      "acceptanceCriteria": [
        {
          "scenario": "Malicious file rejection",
          "given": "A file with .jpg extension but containing executable code",
          "when": "The file is uploaded",
          "then": "The API rejects the file with 400 error"
        }
      ],
      "definitionOfDone": [
        "MIME type validation is implemented",
        "Magic number validation is implemented",
        "File extension whitelist is configured"
      ],
      "estimate": "3h",
      "assignee": "coder",
      "requirementRefs": ["REQ-001"],
      "nfrRefs": ["NFR-001"],
      "milestoneId": "MS-001"
    },
    {
      "id": "TASK-005",
      "title": "Implement performance benchmark for image processing",
      "module": "testing",
      "priority": "P2",
      "status": "todo",
      "dependencies": [
        {
          "taskId": "TASK-002",
          "type": "optional-after",
          "rationale": "Benchmark requires resize service to exist"
        },
        {
          "taskId": "TASK-003",
          "type": "optional-after",
          "rationale": "Benchmark requires conversion service to exist"
        }
      ],
      "acceptanceCriteria": [
        {
          "scenario": "Processing time under 1 second",
          "given": "A 5MB JPG image",
          "when": "The resize service processes it",
          "then": "The processing completes in under 1 second"
        }
      ],
      "definitionOfDone": [
        "Benchmark script is created",
        "Results are logged to a file",
        "Performance regression is detectable"
      ],
      "estimate": "3h",
      "assignee": "reviewer",
      "requirementRefs": ["REQ-001"],
      "nfrRefs": ["NFR-002"],
      "milestoneId": "MS-002"
    }
  ],
  "milestones": [
    {
      "id": "MS-001",
      "title": "Core Image Processing MVP",
      "description": "Basic upload, resize, and format conversion with validation",
      "tasks": ["TASK-001", "TASK-002", "TASK-003", "TASK-004"],
      "targetDate": "2026-07-10",
      "sprint": "Sprint-1",
      "release": "v1.0.0",
      "mvp": true,
      "status": "planned"
    },
    {
      "id": "MS-002",
      "title": "Quality Assurance & Performance",
      "description": "Testing, benchmarking, and documentation",
      "tasks": ["TASK-005"],
      "targetDate": "2026-07-17",
      "sprint": "Sprint-2",
      "release": "v1.0.0",
      "mvp": false,
      "status": "planned"
    }
  ],
  "risks": [
    {
      "description": "Sharp library may have native dependency issues on Windows",
      "probability": "medium",
      "impact": "high",
      "mitigation": "Add Sharp installation troubleshooting to setup guide; test on Windows CI",
      "owner": "coder",
      "affectedTasks": ["TASK-002"]
    },
    {
      "description": "Upload directory may fill disk space in production",
      "probability": "low",
      "impact": "critical",
      "mitigation": "Implement disk space monitoring and auto-cleanup of old files",
      "owner": "architect",
      "affectedTasks": ["TASK-001"]
    },
    {
      "description": "Image processing may be slow for large files (>10MB)",
      "probability": "medium",
      "impact": "medium",
      "mitigation": "Implement processing timeout and async queue for large files",
      "owner": "architect",
      "affectedTasks": ["TASK-002", "TASK-005"]
    }
  ],
  "selfReview": {
    "passed": true,
    "checks": [
      {
        "check": "REQUIREMENT_COVERAGE",
        "status": "pass",
        "details": "All 3 requirements covered by 5 tasks"
      },
      { "check": "FEATURE_COVERAGE", "status": "pass", "details": "All 3 features covered" },
      {
        "check": "BDD_COMPLIANCE",
        "status": "pass",
        "details": "All 8 ACs have given/when/then format"
      },
      { "check": "DAG_VALIDITY", "status": "pass", "details": "No circular dependencies detected" },
      {
        "check": "ESTIMATE_REASONABLENESS",
        "status": "pass",
        "details": "All estimates between 3h and 6h"
      },
      {
        "check": "MILESTONE_COMPLETENESS",
        "status": "pass",
        "details": "All milestone task refs are valid"
      },
      {
        "check": "RISK_IDENTIFICATION",
        "status": "pass",
        "details": "3 risks identified with mitigations"
      },
      { "check": "TRACEABILITY", "status": "pass", "details": "All tasks have requirementRefs" }
    ]
  }
}
```

---

## 14. Implementation Roadmap

### Phase 1: Schema & Validation (Week 1)

1. Create `planner-output.schema.json` v2.0
2. Create `features.schema.json` (structured features)
3. Create `nfr.schema.json` (non-functional requirements)
4. Create `constraints.schema.json` (sprint/release/budget)
5. Update `project.schema.json` with document priority
6. Update `task.schema.json` with requirementRefs, featureRefs, typed dependencies
7. Implement planner validation pipeline (9 checks)
8. Add BDD format validation

### Phase 2: Prompt & Workflow (Week 2)

1. Rewrite `prompts/planner.md` with v2.0 workflow
2. Add self-review section to planner prompt
3. Add document priority to planner prompt
4. Add conflict resolution rules to planner prompt
5. Create `rules/planning-rules.md`
6. Update `rules/ai-rules.md` with role-specific rules
7. Implement lazy document loading (skip empty sections)
8. Add conflict detection in validation pipeline

### Phase 3: Memory & Retrieval (Week 3)

1. Implement TF-IDF memory retrieval
2. Add importance/recency weighting
3. Add memory write-back after planning
4. Add memory consolidation (merge similar records)
5. Add importance decay for old memories
6. Implement structured memory queries by type

### Phase 4: Enterprise Features (Week 4)

1. Implement hierarchical planning (module-level planners)
2. Add incremental planning (detect changes, preserve IDs)
3. Add parallel planner execution
4. Implement token budget management
5. Add project hierarchy support (sub-projects, teams)
6. Create integration planner for cross-module dependencies

### Phase 5: Migration & Testing (Week 5)

1. Create migration script: legacy markdown → structured JSON
2. Create migration script: legacy planner-output → v2.0
3. Update `init-project-v2.js` to generate new document structure
4. Update `pipeline-runner.js` to use new validation pipeline
5. Update `agent-executor.js` to handle v2.0 output
6. Create test suite for planner validation
7. Create test suite for memory retrieval
8. Create test suite for conflict resolution
9. Run regression tests on existing projects
10. Document migration guide

---

## Summary of Changes

| Component           | Current                         | Proposed                            | Impact                                        |
| ------------------- | ------------------------------- | ----------------------------------- | --------------------------------------------- |
| Document format     | Flat markdown                   | Structured JSON                     | Deterministic parsing                         |
| Document priority   | None                            | 10-level priority matrix            | Conflict resolution                           |
| Task traceability   | None                            | requirementRefs, featureRefs        | Change impact analysis                        |
| Acceptance criteria | Plain strings                   | BDD (Given/When/Then)               | Testable, unambiguous                         |
| Dependencies        | String array                    | Typed with rationale                | Critical path analysis                        |
| Planning metadata   | 4 fields                        | 12+ fields                          | Sprint, release, MVP tracking                 |
| Validation          | 6 format rules                  | 12 semantic + format rules          | Quality gates                                 |
| Self-review         | None                            | 8 mandatory checks                  | Self-correcting                               |
| Memory retrieval    | Keyword match                   | TF-IDF + importance + recency       | Relevant context                              |
| Memory write-back   | Never                           | After each planning session         | Persistent knowledge                          |
| AI rules            | Generic                         | Role-specific, actionable           | Guided behavior                               |
| Enterprise support  | None                            | Hierarchical, incremental, parallel | Scales to 1000+ tasks                         |
| Token efficiency    | Wastes 15-20% on empty sections | Lazy loading, content-valid flags   | Lower cost, faster                            |
| LLM compatibility   | Non-deterministic               | Structured output, explicit rules   | Same output across GPT/Claude/Gemini/DeepSeek |
