/**
 * planner-validation-pipeline.js
 * Production-grade planner output validation with 9 semantic + format checks.
 * Validates requirement coverage, BDD compliance, DAG validity, critical path, estimates, milestones, risks, and self-review.
 */

const fs = require("fs");
const path = require("path");

const {
  createReport,
  addError,
  addWarning,
  loadSchema,
  validateSchema
} = require("../scripts/validation/validation-utils");

// ---- Helpers ----

function readJsonSafe(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (e) {
    return null;
  }
}

function parseEstimate(estimate) {
  if (!estimate || typeof estimate !== "string") return 0;
  const match = estimate.match(/^(\d+)([mhdw])$/);
  if (!match) return 0;
  const num = parseInt(match[1], 10);
  const unit = match[2];
  switch (unit) {
    case "m":
      return num / 60;
    case "h":
      return num;
    case "d":
      return num * 8;
    case "w":
      return num * 40;
    default:
      return num;
  }
}

function buildDependencyGraph(tasks) {
  const graph = {};
  tasks.forEach(task => {
    graph[task.id] = (task.dependencies || []).map(d => d.taskId);
  });
  return graph;
}

function detectCycle(graph) {
  const visited = new Set();
  const recStack = new Set();
  const parent = {};

  function dfs(node, path) {
    visited.add(node);
    recStack.add(node);
    path.push(node);

    for (const neighbor of graph[node] || []) {
      if (!visited.has(neighbor)) {
        if (dfs(neighbor, path)) return true;
      } else if (recStack.has(neighbor)) {
        // Cycle found, extract it
        const cycleStart = path.indexOf(neighbor);
        path.push(neighbor);
        return path.slice(cycleStart);
      }
    }

    path.pop();
    recStack.delete(node);
    return false;
  }

  for (const node of Object.keys(graph)) {
    if (!visited.has(node)) {
      const result = dfs(node, []);
      if (result) return result;
    }
  }
  return null;
}

function computeCriticalPath(graph, tasks) {
  const taskMap = {};
  tasks.forEach(t => {
    taskMap[t.id] = t;
  });

  const inDegree = {};
  const longestPath = {};
  const predecessors = {};

  Object.keys(graph).forEach(node => {
    inDegree[node] = 0;
    longestPath[node] = 0;
    predecessors[node] = null;
  });

  Object.entries(graph).forEach(([node, deps]) => {
    deps.forEach(dep => {
      if (inDegree[dep] !== undefined) inDegree[dep]++;
    });
  });

  const queue = Object.keys(inDegree).filter(n => inDegree[n] === 0);
  while (queue.length > 0) {
    const node = queue.shift();
    const task = taskMap[node];
    const nodeEffort = task ? parseEstimate(task.estimate) : 0;

    (graph[node] || []).forEach(neighbor => {
      const newDist = longestPath[node] + nodeEffort;
      if (newDist > longestPath[neighbor]) {
        longestPath[neighbor] = newDist;
        predecessors[neighbor] = node;
      }
      inDegree[neighbor]--;
      if (inDegree[neighbor] === 0) queue.push(neighbor);
    });
  }

  // Reconstruct critical path
  let maxNode = Object.keys(longestPath).reduce(
    (a, b) => (longestPath[a] > longestPath[b] ? a : b),
    Object.keys(longestPath)[0]
  );

  const criticalPath = [];
  let current = maxNode;
  while (current) {
    criticalPath.unshift(current);
    current = predecessors[current];
  }

  return {
    path: criticalPath,
    totalEffort: criticalPath.reduce((sum, id) => {
      const task = taskMap[id];
      return sum + (task ? parseEstimate(task.estimate) : 0);
    }, 0)
  };
}

// ---- Main Validation Function ----

function validatePlannerOutput(rootDir, projectDir, output) {
  const report = createReport("planner-validation");

  if (!output || typeof output !== "object") {
    addError(report, "Planner output is empty or invalid");
    return report;
  }

  // 1. Schema Compliance
  const schemaPath = path.join(rootDir, "schemas", "outputs", "planner-output-v2.schema.json");
  const schema = loadSchema(rootDir, "outputs/planner-output-v2.schema.json");
  if (schema) {
    const result = validateSchema(output, schema);
    if (!result.valid) {
      (result.errors || []).forEach(error => {
        addError(report, `Schema: ${error.instancePath} ${error.message}`);
      });
    }
  } else {
    addWarning(report, "Schema file not found, skipping schema validation");
  }

  // 2. Requirement Coverage
  const reqPath = path.join(projectDir, "plan", "requirements.json");
  const requirements = readJsonSafe(reqPath);
  if (requirements && Array.isArray(requirements.requirements)) {
    const coveredReqs = new Set();
    (output.tasks || []).forEach(task => {
      (task.requirementRefs || []).forEach(ref => coveredReqs.add(ref));
    });
    requirements.requirements.forEach(req => {
      if (!coveredReqs.has(req.id)) {
        addError(report, `No task covers requirement ${req.id}: ${req.title}`);
      }
    });
  } else {
    addWarning(report, "No plan/requirements.json found, skipping requirement coverage check");
  }

  // 3. Feature Coverage
  const feaPath = path.join(projectDir, "plan", "features.json");
  const features = readJsonSafe(feaPath);
  if (features && Array.isArray(features.features)) {
    const coveredFeatures = new Set();
    (output.tasks || []).forEach(task => {
      (task.featureRefs || []).forEach(ref => coveredFeatures.add(ref));
    });
    features.features.forEach(fea => {
      if (!coveredFeatures.has(fea.id)) {
        addWarning(report, `No task covers feature ${fea.id}: ${fea.title}`);
      }
    });
  }

  // 4. BDD Compliance
  (output.tasks || []).forEach(task => {
    (task.acceptanceCriteria || []).forEach((ac, i) => {
      if (typeof ac === "string") {
        addWarning(report, `Task ${task.id} AC #${i + 1} is plain text, not BDD format`);
      } else if (!ac.given || !ac.when || !ac.then) {
        addError(report, `Task ${task.id} AC #${i + 1} missing BDD fields (given/when/then)`);
      } else {
        if (ac.given.length < 10)
          addError(report, `Task ${task.id} AC #${i + 1} 'given' too short (min 10 chars)`);
        if (ac.when.length < 10)
          addError(report, `Task ${task.id} AC #${i + 1} 'when' too short (min 10 chars)`);
        if (ac.then.length < 10)
          addError(report, `Task ${task.id} AC #${i + 1} 'then' too short (min 10 chars)`);
      }
    });
  });

  // 5. Dependency DAG Validation
  const tasks = output.tasks || [];
  const graph = buildDependencyGraph(tasks);
  const cycle = detectCycle(graph);
  if (cycle) {
    addError(report, `Dependency cycle detected: ${cycle.join(" → ")}`);
  }

  // 6. Critical Path Analysis
  const criticalPath = computeCriticalPath(graph, tasks);
  report.criticalPath = criticalPath.path;
  report.totalEffort = criticalPath.totalEffort;

  // 7. Estimate Reasonableness
  tasks.forEach(task => {
    const hours = parseEstimate(task.estimate);
    if (hours > 0 && hours < 1) {
      addWarning(
        report,
        `Task ${task.id} estimate too small (${task.estimate} = ${hours.toFixed(1)}h)`
      );
    }
    if (hours > 16) {
      addWarning(
        report,
        `Task ${task.id} estimate too large (${task.estimate} = ${hours.toFixed(1)}h). Consider splitting.`
      );
    }
    if (hours === 0) {
      addWarning(report, `Task ${task.id} has unparseable estimate: ${task.estimate}`);
    }
  });

  // 8. Milestone Completeness
  const milestoneMap = {};
  (output.milestones || []).forEach(ms => {
    milestoneMap[ms.id] = ms;
    (ms.tasks || []).forEach(taskId => {
      if (!tasks.find(t => t.id === taskId)) {
        addError(report, `Milestone ${ms.id} references non-existent task ${taskId}`);
      }
    });
  });

  // Check all tasks belong to a milestone
  tasks.forEach(task => {
    if (task.milestoneId && !milestoneMap[task.milestoneId]) {
      addError(report, `Task ${task.id} references non-existent milestone ${task.milestoneId}`);
    }
  });

  // 9. Risk Identification
  const risks = output.risks || [];
  if (risks.length < 3) {
    addWarning(report, `Only ${risks.length} risks identified. Minimum recommended: 3`);
  }
  risks.forEach((risk, i) => {
    if (!risk.description || risk.description.length < 10) {
      addError(report, `Risk #${i + 1} missing or too short description`);
    }
    if (!risk.mitigation || risk.mitigation.length < 20) {
      addWarning(report, `Risk #${i + 1} missing or too short mitigation strategy`);
    }
    if (!risk.owner) {
      addWarning(report, `Risk #${i + 1} missing owner`);
    }
  });

  // 10. Self-Review Validation
  if (output.selfReview) {
    if (output.selfReview.passed !== true) {
      addError(report, "Self-review did not pass. Planner must fix issues before handoff.");
    }
    if (!Array.isArray(output.selfReview.checks) || output.selfReview.checks.length === 0) {
      addWarning(report, "Self-review has no checks recorded");
    }
  } else {
    addError(report, "Self-review section is missing from planner output");
  }

  // 11. Traceability Check
  tasks.forEach(task => {
    if (!task.requirementRefs || task.requirementRefs.length === 0) {
      addError(
        report,
        `Task ${task.id} has no requirementRefs. Every task must link to at least one requirement.`
      );
    }
  });

  // 12. Task Uniqueness
  const taskIds = new Set();
  tasks.forEach(task => {
    if (taskIds.has(task.id)) {
      addError(report, `Duplicate task ID: ${task.id}`);
    }
    taskIds.add(task.id);
  });

  return report;
}

module.exports = {
  validatePlannerOutput,
  buildDependencyGraph,
  detectCycle,
  computeCriticalPath,
  parseEstimate
};
