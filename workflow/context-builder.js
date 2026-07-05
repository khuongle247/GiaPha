/**
 * context-builder.js
 * Phase 1+7+8: Runtime Context Builder with priority resolution, budget management, and role-specific assembly.
 * Dynamically assembles context for each agent, removing duplication, resolving document priority,
 * injecting only required files, skipping empty documents, enforcing token budget.
 */

const path = require("path");
const { readJsonSafe, readTextSafe } = require("../scripts/validation/validation-utils");
const runtimeMetrics = require("./runtime-metrics");

const DEFAULT_BUDGET = 8000; // tokens

class ContextBuilder {
  constructor(rootDir, projectDir, role, options = {}) {
    this.rootDir = rootDir;
    this.projectDir = projectDir;
    this.role = role;
    this.tokenBudget = options.tokenBudget || DEFAULT_BUDGET;
    this.verbose = options.verbose || false;
    runtimeMetrics.getSession(path.basename(projectDir));
  }

  loadProject() {
    return readJsonSafe(path.join(this.projectDir, "project.json")) || {};
  }

  loadCurrentTask() {
    return readJsonSafe(path.join(this.projectDir, "tasks", "current-task.json")) || {};
  }

  loadMemory() {
    const memPath = path.join(this.projectDir, "memory", "memory-summary.json");
    return readJsonSafe(memPath) || {};
  }

  loadDoc(filePath) {
    const fullPath = path.join(this.projectDir, filePath);
    const ext = path.extname(filePath);
    if (ext === ".json") {
      return readJsonSafe(fullPath);
    }
    return readTextSafe(fullPath);
  }

  hasContent(filePath) {
    const fullPath = path.join(this.projectDir, filePath);
    try {
      if (!require("fs").existsSync(fullPath)) return false;
      const stat = require("fs").statSync(fullPath);
      return stat.size > 10;
    } catch (e) {
      return false;
    }
  }

  getRoleDocuments() {
    const docs = {
      planner: [
        { path: "plan/requirements.json", key: "requirements", priority: 3 },
        { path: "plan/features.json", key: "features", priority: 4 },
        { path: "plan/nfr.json", key: "nfr", priority: 5 },
        { path: "plan/constraints.json", key: "constraints", priority: 6 },
        { path: "docs/requirements.md", key: "requirements-md", priority: 3 },
        { path: "docs/features.md", key: "features-md", priority: 4 },
        { path: "docs/architecture.md", key: "architecture", priority: 5 },
        { path: "context/tech-stack.md", key: "tech-stack", priority: 6 },
        { path: "rules/planning-rules.md", key: "planning-rules", priority: 7 },
        { path: "rules/coding-rules.md", key: "coding-rules", priority: 8 },
        { path: "rules/security-rules.md", key: "security-rules", priority: 9 },
        { path: "context/ai-rules.md", key: "ai-rules", priority: 7 }
      ],
      architect: [
        { path: "plan/requirements.json", key: "requirements", priority: 3 },
        { path: "plan/features.json", key: "features", priority: 4 },
        { path: "docs/architecture.md", key: "architecture", priority: 5 },
        { path: "context/tech-stack.md", key: "tech-stack", priority: 6 },
        { path: "rules/coding-rules.md", key: "coding-rules", priority: 8 },
        { path: "rules/security-rules.md", key: "security-rules", priority: 9 }
      ],
      coder: [
        { path: "plan/features.json", key: "features", priority: 4 },
        { path: "docs/architecture.md", key: "architecture", priority: 5 },
        { path: "context/tech-stack.md", key: "tech-stack", priority: 6 },
        { path: "rules/coding-rules.md", key: "coding-rules", priority: 8 },
        { path: "rules/security-rules.md", key: "security-rules", priority: 9 }
      ],
      reviewer: [
        { path: "plan/requirements.json", key: "requirements", priority: 3 },
        { path: "plan/features.json", key: "features", priority: 4 },
        { path: "rules/coding-rules.md", key: "coding-rules", priority: 8 },
        { path: "rules/security-rules.md", key: "security-rules", priority: 9 }
      ],
      debugger: []
    };
    return docs[this.role] || docs.planner;
  }

  estimateTokens(text) {
    if (!text) return 0;
    return Math.ceil(text.length / 3.5);
  }

  resolveConflicts(documents) {
    const conflicts = [];
    // Check auth conflict
    const authDocs = documents.filter(d => {
      const text = typeof d.content === "string" ? d.content : JSON.stringify(d.content);
      return text.toLowerCase().includes("auth") || text.toLowerCase().includes("authentication");
    });
    if (authDocs.length > 1) {
      const hasRequired = authDocs.some(d => {
        const text = typeof d.content === "string" ? d.content : JSON.stringify(d.content);
        return (
          text.toLowerCase().includes("authentication required") ||
          text.toLowerCase().includes("auth required")
        );
      });
      const hasNotRequired = authDocs.some(d => {
        const text = typeof d.content === "string" ? d.content : JSON.stringify(d.content);
        return (
          text.toLowerCase().includes("no authentication") ||
          text.toLowerCase().includes("authentication not required")
        );
      });
      if (hasRequired && hasNotRequired) {
        // Higher priority wins (lower number = higher priority)
        const sorted = authDocs.sort((a, b) => a.priority - b.priority);
        conflicts.push({
          type: "auth",
          documents: authDocs.map(d => d.path),
          resolved: `Higher priority document ${sorted[0].path} (priority ${sorted[0].priority}) overrides lower priority documents`,
          winner: sorted[0].path
        });
      }
    }
    return conflicts;
  }

  build() {
    runtimeMetrics.startTimer("contextBuild");

    const project = this.loadProject();
    const currentTask = this.loadCurrentTask();
    const memory = this.loadMemory();

    // Core context always included
    const core = [
      { key: "project", content: project, priority: 0, required: true },
      { key: "current-role", content: { role: this.role }, priority: 1, required: true },
      { key: "current-task", content: currentTask, priority: 2, required: false }
    ];

    // Role-specific documents
    const roleDocs = this.getRoleDocuments();
    const documents = roleDocs
      .filter(doc => this.hasContent(doc.path))
      .map(doc => ({
        key: doc.key,
        path: doc.path,
        content: this.loadDoc(doc.path),
        priority: doc.priority,
        resolved: true
      }));

    // Resolve conflicts
    const conflicts = this.resolveConflicts(documents);

    // Combine all context
    let allContext = [...core, ...documents];

    // Sort by priority (ascending)
    allContext.sort((a, b) => (a.priority || 99) - (b.priority || 99));

    // Calculate total tokens
    let totalTokens = 0;
    const serialized = [];

    for (const item of allContext) {
      const text =
        typeof item.content === "string" ? item.content : JSON.stringify(item.content, null, 2);
      const tokens = this.estimateTokens(text);

      // Check budget (required items are never dropped)
      if (item.required || totalTokens + tokens <= this.tokenBudget) {
        serialized.push({ key: item.key, text, tokens, priority: item.priority });
        totalTokens += tokens;
      } else {
        if (this.verbose) {
          console.log(
            `[ContextBuilder] Skipped ${item.key} (${tokens} tokens, budget ${this.tokenBudget - totalTokens} remaining)`
          );
        }
      }
    }

    // If still over budget, remove lowest priority non-required items
    if (totalTokens > this.tokenBudget && serialized.length > 0) {
      // Sort by priority descending (lowest priority first)
      serialized.sort((a, b) => (b.priority || 99) - (a.priority || 99));

      while (totalTokens > this.tokenBudget && serialized.length > 0) {
        const removed = serialized.shift();
        totalTokens -= removed.tokens;
        if (this.verbose) {
          console.log(
            `[ContextBuilder] Force-removed ${removed.key} (${removed.tokens} tokens) to meet budget`
          );
        }
      }

      // Restore original order
      serialized.sort((a, b) => (a.priority || 99) - (b.priority || 99));
    }

    runtimeMetrics.stopTimer("contextBuild");
    runtimeMetrics.record("contextSize", totalTokens);

    return {
      sections: serialized,
      totalTokens,
      budget: this.tokenBudget,
      usagePercent: Math.round((totalTokens / this.tokenBudget) * 100),
      conflicts,
      count: serialized.length
    };
  }

  serialize() {
    const context = this.build();
    const parts = context.sections.map(s => {
      return `## ${s.key.toUpperCase()}\n\n${s.text}`;
    });

    // Add conflict resolution info
    if (context.conflicts.length > 0) {
      const conflictSection = context.conflicts
        .map(
          c => `- **Conflict detected**: ${c.documents.join(", ")}\n  **Resolution**: ${c.resolved}`
        )
        .join("\n");
      parts.push(`## CONFLICT RESOLUTIONS\n\n${conflictSection}`);
    }

    return parts.join("\n\n---\n\n");
  }
}

module.exports = ContextBuilder;
