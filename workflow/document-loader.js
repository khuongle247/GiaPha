/**
 * document-loader.js
 * Lazy document loading with content-valid filtering and conflict detection.
 * Only loads documents that have meaningful content and are relevant to the current role.
 * Detects conflicts between documents using the priority system.
 */

const fs = require("fs");
const path = require("path");

const { readJsonSafe, readTextSafe } = require("../scripts/validation/validation-utils");

// Default priority matrix (1 = highest)
const DEFAULT_PRIORITY = {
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
};

// Minimum content length to consider a document "valid" (not empty placeholder)
const MIN_CONTENT_LENGTH = 50;

// Documents relevant per role
const ROLE_DOCUMENTS = {
  planner: [
    "plan/requirements.json",
    "plan/features.json",
    "plan/nfr.json",
    "plan/constraints.json",
    "architecture/architecture.json",
    "architecture/tech-stack.json",
    "rules/planning-rules.md",
    "rules/coding-rules.md",
    "rules/security-rules.md",
    "memory/memory.json",
    "memory/memory-summary.json",
    "tasks/tasks.json",
    "tasks/current-task.json"
  ],
  architect: [
    "plan/requirements.json",
    "plan/features.json",
    "plan/nfr.json",
    "architecture/architecture.json",
    "architecture/tech-stack.json",
    "rules/planning-rules.md",
    "rules/coding-rules.md",
    "rules/security-rules.md",
    "memory/memory.json",
    "memory/memory-summary.json"
  ],
  coder: [
    "plan/features.json",
    "architecture/architecture.json",
    "architecture/tech-stack.json",
    "rules/coding-rules.md",
    "rules/security-rules.md",
    "memory/memory.json",
    "memory/memory-summary.json",
    "tasks/tasks.json",
    "tasks/current-task.json"
  ],
  reviewer: [
    "plan/requirements.json",
    "plan/features.json",
    "rules/coding-rules.md",
    "rules/security-rules.md",
    "memory/memory.json",
    "tasks/tasks.json",
    "tasks/current-task.json"
  ],
  debugger: [
    "memory/memory.json",
    "memory/memory-summary.json",
    "tasks/tasks.json",
    "tasks/current-task.json"
  ]
};

// ---- Content Validation ----

function hasContent(filePath) {
  try {
    if (!fs.existsSync(filePath)) return false;
    const stat = fs.statSync(filePath);
    if (stat.size < 10) return false; // Too small to have meaningful content
    const ext = path.extname(filePath);
    if (ext === ".json") {
      const data = readJsonSafe(filePath);
      if (!data) return false;
      const str = JSON.stringify(data);
      return str.length > MIN_CONTENT_LENGTH;
    }
    const text = readTextSafe(filePath);
    return text.trim().length > MIN_CONTENT_LENGTH;
  } catch (e) {
    return false;
  }
}

// ---- Priority Loading ----

function loadPriority(rootDir, projectDir) {
  const project = readJsonSafe(path.join(projectDir, "project.json"));
  if (project && project.documentPriority) {
    return project.documentPriority;
  }
  return DEFAULT_PRIORITY;
}

// ---- Conflict Detection ----

function detectConflicts(rootDir, projectDir, loadedDocs) {
  const conflicts = [];
  const priority = loadPriority(rootDir, projectDir);

  // Sort loaded docs by priority
  const sorted = Object.entries(loadedDocs)
    .filter(([key]) => priority[key] !== undefined)
    .sort((a, b) => (priority[a[0]] || 99) - (priority[b[0]] || 99));

  // Check for common conflict patterns
  const patterns = [
    {
      name: "auth-requirement",
      description: "Authentication requirement conflict",
      check: docs => {
        const authRequired = [];
        const authNotRequired = [];
        Object.entries(docs).forEach(([key, content]) => {
          const text = typeof content === "string" ? content : JSON.stringify(content);
          if (
            text.toLowerCase().includes("authentication required") ||
            text.toLowerCase().includes("auth required")
          ) {
            authRequired.push(key);
          }
          if (
            text.toLowerCase().includes("no authentication") ||
            text.toLowerCase().includes("authentication not required") ||
            text.toLowerCase().includes("no auth")
          ) {
            authNotRequired.push(key);
          }
        });
        if (authRequired.length > 0 && authNotRequired.length > 0) {
          return {
            documents: [...authRequired, ...authNotRequired],
            description: `Authentication conflict: ${authRequired.join(", ")} require auth, ${authNotRequired.join(", ")} say no auth`,
            resolution: `Priority ${priority[authRequired[0]] || 99} (${authRequired[0]}) overrides priority ${priority[authNotRequired[0]] || 99} (${authNotRequired[0]})`
          };
        }
        return null;
      }
    },
    {
      name: "type-conflict",
      description: "Project type vs architecture type conflict",
      check: docs => {
        const project = docs["project.json"];
        const arch = docs["architecture/architecture.json"];
        if (project && arch) {
          const projectType = project.type || "";
          const archText = typeof arch === "string" ? arch : JSON.stringify(arch);
          // If project says "react" but architecture says "node.js" or "spring-boot"
          if (projectType === "react" && archText.toLowerCase().includes("spring boot")) {
            return {
              documents: ["project.json", "architecture/architecture.json"],
              description: `Project type is "${projectType}" but architecture describes a different stack`,
              resolution: `Priority 1 (project.json) overrides priority 5 (architecture). Using ${projectType}.`
            };
          }
        }
        return null;
      }
    }
  ];

  patterns.forEach(pattern => {
    const result = pattern.check(loadedDocs);
    if (result) {
      conflicts.push(result);
    }
  });

  return conflicts;
}

// ---- Lazy Document Loader ----

function loadDocuments(rootDir, projectDir, role, options = {}) {
  const project = readJsonSafe(path.join(projectDir, "project.json")) || {};
  const priority = loadPriority(rootDir, projectDir);
  const relevantDocs = ROLE_DOCUMENTS[role] || ROLE_DOCUMENTS.planner;

  const loaded = {};

  // Always include project.json
  loaded["project.json"] = project;

  // Load relevant documents that have content
  relevantDocs.forEach(docPath => {
    const fullPath = path.join(projectDir, docPath);
    if (!hasContent(fullPath)) {
      if (options.verbose) {
        console.log(`[DocumentLoader] Skipping empty doc: ${docPath}`);
      }
      return;
    }

    const ext = path.extname(docPath);
    if (ext === ".json") {
      loaded[docPath] = readJsonSafe(fullPath);
    } else {
      loaded[docPath] = readTextSafe(fullPath);
    }
  });

  // Detect conflicts
  const conflicts = detectConflicts(rootDir, projectDir, loaded);

  // Sort by priority for deterministic output
  const sortedDocs = Object.entries(loaded).sort((a, b) => {
    const pa = priority[a[0]] || 99;
    const pb = priority[b[0]] || 99;
    return pa - pb;
  });

  return {
    documents: sortedDocs,
    conflicts,
    priority,
    stats: {
      totalLoaded: sortedDocs.length,
      totalConflicts: conflicts.length,
      skippedEmpty: relevantDocs.length - sortedDocs.length + 1 // +1 for project.json
    }
  };
}

// ---- Prompt Assembly (only include docs with content) ----

function assemblePromptContext(rootDir, projectDir, role) {
  const bundle = loadDocuments(rootDir, projectDir, role);
  const sections = [];

  bundle.documents.forEach(([docPath, content]) => {
    const label = docPath.replace(/\.[^/.]+$/, "").replace(/[/\\]/g, " > ");
    if (typeof content === "object") {
      sections.push(`## ${label}\n\n\`\`\`json\n${JSON.stringify(content, null, 2)}\n\`\`\``);
    } else {
      sections.push(`## ${label}\n\n${content}`);
    }
  });

  // Add conflict warnings
  if (bundle.conflicts.length > 0) {
    const conflictSection = bundle.conflicts
      .map(c => `- **Conflict**: ${c.description}\n  **Resolution**: ${c.resolution}`)
      .join("\n");
    sections.push(`## Document Conflicts\n\n${conflictSection}`);
  }

  return {
    context: sections.join("\n\n---\n\n"),
    conflicts: bundle.conflicts,
    stats: bundle.stats
  };
}

module.exports = {
  loadDocuments,
  assemblePromptContext,
  detectConflicts,
  hasContent,
  DEFAULT_PRIORITY,
  ROLE_DOCUMENTS
};
