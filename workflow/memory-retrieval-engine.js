/**
 * memory-retrieval-engine.js v2.0
 * Production-grade memory retrieval with TF-IDF scoring, importance/recency weighting,
 * type-specific boosts, and automatic write-back after planning sessions.
 */

const fs = require("fs");
const path = require("path");

const { readJsonSafe, writeJson } = require("../scripts/validation/validation-utils");

// ---- Constants ----

const MEMORY_WEIGHTS = {
  importance: 0.4,
  recency: 0.3,
  relevance: 0.2,
  type: 0.1
};

const TYPE_BOOST = {
  decision: 1.0,
  architecture: 1.0,
  completedTask: 0.8,
  bug: 1.2,
  convention: 0.6,
  risk: 1.1
};

const MEMORY_DECAY_DAYS = 30;
const MIN_SCORE = 0.05;
const DEFAULT_LIMIT = 10;

// ---- Path Helpers ----

function getProjectDir(rootDir, projectName) {
  return path.join(rootDir, "projects", projectName);
}

// ---- File Operations ----

function loadMemory(projectDir) {
  const memoryPath = path.join(projectDir, "memory", "memory.json");
  const defaultMemory = {
    schemaVersion: "1.0.0",
    decisions: [],
    architecture: [],
    completedTasks: [],
    bugs: [],
    conventions: [],
    risks: []
  };
  return readJsonSafe(memoryPath) || defaultMemory;
}

function saveMemory(projectDir, memory) {
  const memoryPath = path.join(projectDir, "memory", "memory.json");
  writeJson(memoryPath, memory);
}

function updateMemorySummary(projectDir) {
  const memory = loadMemory(projectDir);
  const summaryPath = path.join(projectDir, "memory", "memory-summary.json");

  const allRecords = getAllMemories(memory);
  const totalRecords = allRecords.length;

  const summary = {
    schemaVersion: "1.0.0",
    stats: {
      totalRecords,
      decisions: memory.decisions.length,
      architecture: memory.architecture.length,
      completedTasks: memory.completedTasks.length,
      bugs: memory.bugs.length,
      conventions: memory.conventions.length,
      risks: memory.risks.length
    },
    importantDecisions: memory.decisions
      .filter(d => d.importance >= 4)
      .sort((a, b) => b.importance - a.importance)
      .slice(0, 5),
    importantConventions: memory.conventions.filter(c => c.importance >= 3).slice(0, 5),
    recentTasks: memory.completedTasks
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 5),
    knownBugs: memory.bugs.filter(b => b.severity && b.severity.startsWith("P0")).slice(0, 5),
    risks: memory.risks
      .filter(r => r.status === "identified" || r.status === "monitoring")
      .slice(0, 5),
    updatedAt: new Date().toISOString()
  };

  writeJson(summaryPath, summary);
  return summary;
}

// ---- TF-IDF Computation ----

function computeTfIdf(query, text) {
  if (!query || !text) return 0;

  const queryTerms = query
    .toLowerCase()
    .split(/\s+/)
    .filter(t => t.length > 2);
  if (queryTerms.length === 0) return 0;

  const textLower = text.toLowerCase();
  let matches = 0;
  queryTerms.forEach(term => {
    // Count occurrences in text
    const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g");
    const occurrences = (textLower.match(regex) || []).length;
    if (occurrences > 0) {
      // TF: log-normalized term frequency
      matches += Math.log(1 + occurrences);
    }
  });

  // Normalize by query length
  return matches / queryTerms.length;
}

// ---- Scoring ----

function scoreMemory(memory, query, now) {
  const ageMs = now - new Date(memory.timestamp).getTime();
  const ageDays = ageMs / (1000 * 60 * 60 * 24);
  const recencyScore = Math.max(0, 1 - ageDays / MEMORY_DECAY_DAYS);

  const importanceScore = (memory.importance || 3) / 5;

  const relevanceScore =
    computeTfIdf(query, memory.description || "") + computeTfIdf(query, memory.title || "") * 0.5;

  const typeBoost = TYPE_BOOST[memory.type] || 0.5;

  return (
    MEMORY_WEIGHTS.importance * importanceScore +
    MEMORY_WEIGHTS.recency * recencyScore +
    MEMORY_WEIGHTS.relevance * relevanceScore +
    MEMORY_WEIGHTS.type * typeBoost
  );
}

// ---- Memory Queries ----

function getAllMemories(memory) {
  return [
    ...(memory.decisions || []).map(m => ({ ...m, type: "decision" })),
    ...(memory.architecture || []).map(m => ({ ...m, type: "architecture" })),
    ...(memory.completedTasks || []).map(m => ({ ...m, type: "completedTask" })),
    ...(memory.bugs || []).map(m => ({ ...m, type: "bug" })),
    ...(memory.conventions || []).map(m => ({ ...m, type: "convention" })),
    ...(memory.risks || []).map(m => ({ ...m, type: "risk" }))
  ];
}

function retrieveMemories(rootDir, projectName, query, options = {}) {
  const projectDir = getProjectDir(rootDir, projectName);
  const memory = loadMemory(projectDir);
  const now = Date.now();

  let candidates = getAllMemories(memory);

  // Filter by type if specified
  if (options.types && Array.isArray(options.types) && options.types.length > 0) {
    candidates = candidates.filter(m => options.types.includes(m.type));
  }

  // Filter by importance threshold
  if (options.minImportance) {
    candidates = candidates.filter(m => (m.importance || 1) >= options.minImportance);
  }

  // Filter by recency (days)
  if (options.maxAgeDays) {
    const cutoff = now - options.maxAgeDays * 24 * 60 * 60 * 1000;
    candidates = candidates.filter(m => new Date(m.timestamp).getTime() >= cutoff);
  }

  // Filter by tags
  if (options.tags && Array.isArray(options.tags)) {
    candidates = candidates.filter(m => {
      const memTags = m.tags || [];
      return options.tags.some(t => memTags.includes(t));
    });
  }

  // Score and rank
  const scored = candidates
    .map(m => ({
      ...m,
      score: scoreMemory(m, query || "context", now)
    }))
    .filter(m => m.score > MIN_SCORE)
    .sort((a, b) => b.score - a.score);

  const limit = options.limit || DEFAULT_LIMIT;
  return scored.slice(0, limit);
}

// ---- Memory Write-Back ----

function writeMemory(rootDir, projectName, records) {
  const projectDir = getProjectDir(rootDir, projectName);
  const memory = loadMemory(projectDir);

  const timestamp = new Date().toISOString();

  records.forEach(record => {
    const entry = {
      id: record.id || `MEM-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: record.type,
      timestamp: record.timestamp || timestamp,
      author: record.author || "system",
      description: record.description,
      importance: record.importance || 3,
      ...record
    };

    switch (entry.type) {
      case "decision":
        memory.decisions.push(entry);
        break;
      case "architecture":
        memory.architecture.push(entry);
        break;
      case "completedTask":
        memory.completedTasks.push(entry);
        break;
      case "bug":
        memory.bugs.push(entry);
        break;
      case "convention":
        memory.conventions.push(entry);
        break;
      case "risk":
        memory.risks.push(entry);
        break;
    }
  });

  saveMemory(projectDir, memory);
  updateMemorySummary(projectDir);

  return { written: records.length, total: getAllMemories(memory).length };
}

// ---- Memory Consolidation ----

function consolidateMemories(rootDir, projectName) {
  const projectDir = getProjectDir(rootDir, projectName);
  const memory = loadMemory(projectDir);

  // Archive low-importance, old memories
  const now = Date.now();
  const archiveThreshold = MEMORY_DECAY_DAYS * 2; // 60 days

  const allTypes = ["decisions", "architecture", "completedTasks", "bugs", "conventions", "risks"];
  let archived = 0;

  allTypes.forEach(type => {
    memory[type] = (memory[type] || []).filter(record => {
      const ageMs = now - new Date(record.timestamp).getTime();
      const ageDays = ageMs / (1000 * 60 * 60 * 24);

      // Keep if: high importance OR recent OR still active
      const isImportant = (record.importance || 0) >= 4;
      const isRecent = ageDays < archiveThreshold;
      const isActive = record.status === "active" || record.status === "monitoring";

      if (!isImportant && !isRecent && !isActive) {
        archived++;
        return false;
      }
      return true;
    });
  });

  saveMemory(projectDir, memory);
  updateMemorySummary(projectDir);

  return { archived, remaining: getAllMemories(memory).length };
}

// ---- After-Planning Write-Back ----

function writePlanningMemories(rootDir, projectDir, plannerOutput) {
  if (!plannerOutput) return { written: 0 };

  const records = [];

  // Write decisions
  if (plannerOutput.metadata && plannerOutput.metadata.conflicts) {
    plannerOutput.metadata.conflicts.forEach(conflict => {
      records.push({
        type: "decision",
        importance: 3,
        description: `Conflict resolved: ${conflict.description}`,
        author: "planner",
        references: conflict.documents || [],
        tags: ["conflict", "planning"]
      });
    });
  }

  // Write risks
  if (plannerOutput.risks) {
    plannerOutput.risks.forEach(risk => {
      records.push({
        type: "risk",
        importance: 4,
        description: risk.description,
        author: "planner",
        probability: risk.probability,
        impact: risk.impact,
        mitigation: risk.mitigation,
        owner: risk.owner,
        references: risk.affectedTasks || [],
        tags: ["planning", "risk"]
      });
    });
  }

  // Write assumptions as decisions
  if (plannerOutput.metadata && plannerOutput.metadata.assumptions) {
    plannerOutput.metadata.assumptions.forEach(assumption => {
      records.push({
        type: "decision",
        importance: 2,
        description: `Planning assumption: ${assumption}`,
        author: "planner",
        tags: ["assumption", "planning"]
      });
    });
  }

  if (records.length === 0) return { written: 0 };

  return writeMemory(path.dirname(projectDir), path.basename(projectDir), records);
}

module.exports = {
  retrieveMemories,
  loadMemory,
  saveMemory,
  updateMemorySummary,
  writeMemory,
  consolidateMemories,
  writePlanningMemories,
  scoreMemory,
  computeTfIdf,
  getAllMemories,
  MEMORY_WEIGHTS,
  TYPE_BOOST
};
