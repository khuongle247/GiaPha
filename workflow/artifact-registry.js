/**
 * artifact-registry.js
 * Tracks every artifact with id, task, role, version, parent, timestamp, status.
 * Supports querying by task, role, version, dependencies, and latest.
 */

const fs = require("fs");
const path = require("path");

const { readJsonSafe, writeJson } = require("../scripts/validation/validation-utils");

const REGISTRY_FILE = "artifact-registry.json";

class ArtifactRegistry {
  constructor() {
    this.registries = {};
  }

  getRegistryPath(projectDir) {
    return path.join(projectDir, REGISTRY_FILE);
  }

  load(projectDir) {
    const regPath = this.getRegistryPath(projectDir);
    if (!this.registries[projectDir]) {
      const data = readJsonSafe(regPath) || {
        schemaVersion: "1.0.0",
        artifacts: [],
        nextId: 1
      };
      this.registries[projectDir] = data;
    }
    return this.registries[projectDir];
  }

  save(projectDir) {
    const registry = this.load(projectDir);
    writeJson(this.getRegistryPath(projectDir), registry);
  }

  register(projectDir, entry) {
    const registry = this.load(projectDir);
    const id = entry.id || `ART-${String(registry.nextId).padStart(5, "0")}`;
    const now = new Date().toISOString();

    const artifact = {
      id,
      taskId: entry.taskId || "TASK-000",
      role: entry.role || "planner",
      version: entry.version || 1,
      parentId: entry.parentId || null,
      path: entry.path || null,
      schemaPath: entry.schemaPath || null,
      status: entry.status || "created",
      source: entry.source || "system",
      metadata: entry.metadata || {},
      createdAt: now,
      updatedAt: now
    };

    // Check for duplicate
    const existing = registry.artifacts.findIndex(a => a.id === id);
    if (existing >= 0) {
      registry.artifacts[existing] = {
        ...registry.artifacts[existing],
        ...artifact,
        updatedAt: now
      };
    } else {
      registry.artifacts.push(artifact);
      registry.nextId = Math.max(registry.nextId, registry.artifacts.length + 1);
    }

    this.save(projectDir);
    return artifact;
  }

  update(projectDir, id, updates) {
    const registry = this.load(projectDir);
    const existing = registry.artifacts.find(a => a.id === id);
    if (!existing) return null;

    Object.assign(existing, updates, { updatedAt: new Date().toISOString() });
    this.save(projectDir);
    return existing;
  }

  query(projectDir, filter = {}) {
    const registry = this.load(projectDir);
    let results = [...registry.artifacts];

    if (filter.taskId) {
      results = results.filter(a => a.taskId === filter.taskId);
    }
    if (filter.role) {
      results = results.filter(a => a.role === filter.role);
    }
    if (filter.status) {
      results = results.filter(a => a.status === filter.status);
    }
    if (filter.version) {
      results = results.filter(a => a.version === filter.version);
    }
    if (filter.parentId) {
      results = results.filter(a => a.parentId === filter.parentId);
    }
    if (filter.latest) {
      // Group by role+taskId, take latest
      const grouped = {};
      results.forEach(a => {
        const key = `${a.role}:${a.taskId}`;
        if (!grouped[key] || new Date(a.createdAt) > new Date(grouped[key].createdAt)) {
          grouped[key] = a;
        }
      });
      results = Object.values(grouped);
    }
    if (filter.sortBy) {
      const field = filter.sortBy;
      const dir = filter.sortDir === "asc" ? 1 : -1;
      results.sort((a, b) => {
        if (a[field] < b[field]) return -1 * dir;
        if (a[field] > b[field]) return 1 * dir;
        return 0;
      });
    }

    return results;
  }

  getById(projectDir, id) {
    const registry = this.load(projectDir);
    return registry.artifacts.find(a => a.id === id) || null;
  }

  getLatest(projectDir, role, taskId) {
    const registry = this.load(projectDir);
    const candidates = registry.artifacts.filter(a => a.role === role && a.taskId === taskId);
    if (candidates.length === 0) return null;
    return candidates.reduce((latest, a) =>
      new Date(a.createdAt) > new Date(latest.createdAt) ? a : latest
    );
  }

  getDependents(projectDir, artifactId) {
    const registry = this.load(projectDir);
    return registry.artifacts.filter(a => a.parentId === artifactId);
  }

  count(projectDir, filter = {}) {
    return this.query(projectDir, filter).length;
  }

  size(projectDir) {
    const registry = this.load(projectDir);
    return registry.artifacts.length;
  }

  clear(projectDir) {
    const registry = this.load(projectDir);
    registry.artifacts = [];
    registry.nextId = 1;
    this.save(projectDir);
  }
}

module.exports = new ArtifactRegistry();
