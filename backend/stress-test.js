// Stress Test / Benchmark for Family Tree Generation Algorithm
// Measures in-memory tree building performance for 100, 1000, 5000, and 10000 members.

const performance = require('perf_hooks').performance;

function generateMockMembers(size) {
  const members = [];
  // Root member
  members.push({
    id: "root-1",
    firstName: "Root",
    lastName: "Ancestor",
    parentId: null,
    generation: 1
  });

  for (let i = 2; i <= size; i++) {
    // Parent is randomly selected from previous members to maintain a valid tree structure
    const parentIndex = Math.floor(Math.random() * (i - 1));
    const parent = members[parentIndex];
    members.push({
      id: `member-${i}`,
      firstName: `First-${i}`,
      lastName: `Last-${i}`,
      parentId: parent.id,
      generation: (parent.generation || 1) + 1
    });
  }
  return members;
}

function buildTree(list) {
  const map = {};
  const roots = [];

  // Initialize all map entries
  list.forEach(m => {
    map[m.id] = { ...m, children: [] };
  });

  // Populate children lists and roots list
  list.forEach(m => {
    const mapped = map[m.id];
    if (m.parentId && map[m.parentId]) {
      map[m.parentId].children.push(mapped);
    } else {
      roots.push(mapped);
    }
  });

  return roots;
}

function runBenchmark(size) {
  console.log(`\n========================================`);
  console.log(`Running Stress Test with ${size} family members...`);
  
  const initialMemory = process.memoryUsage().heapUsed;
  
  // 1. Data Generation Time
  const startGen = performance.now();
  const list = generateMockMembers(size);
  const endGen = performance.now();
  
  // 2. Tree Construction Time
  const startBuild = performance.now();
  const tree = buildTree(list);
  const endBuild = performance.now();
  
  const finalMemory = process.memoryUsage().heapUsed;
  const memoryUsedMB = ((finalMemory - initialMemory) / 1024 / 1024).toFixed(2);
  
  console.log(`- Generation Time: ${(endGen - startGen).toFixed(2)} ms`);
  console.log(`- Tree Construction Time: ${(endBuild - startBuild).toFixed(2)} ms`);
  console.log(`- In-Memory Heap Delta: ${memoryUsedMB} MB`);
}

console.log("=== FAMILY TREE GENERATION STRESS TEST ===");
runBenchmark(100);
runBenchmark(1000);
runBenchmark(5000);
runBenchmark(10000);
console.log(`========================================\n`);
