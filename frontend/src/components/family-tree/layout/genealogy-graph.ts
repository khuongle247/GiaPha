import {
  GenealogyPerson,
  SpouseEdge,
  ParentLink,
  CoupleUnit,
} from './types';

export interface NormalizedGraph {
  persons: Map<string, GenealogyPerson>;
  spouses: SpouseEdge[];
  parentLinks: ParentLink[];
  units: CoupleUnit[];
  personToUnit: Map<string, CoupleUnit>;
  unitChildren: Map<string, string[]>; // unitId -> child unitIds
  unitParents: Map<string, string[]>; // unitId -> parent unitIds
  childToParents: Map<string, string[]>; // personId -> parent personIds
  parentToChildren: Map<string, string[]>; // personId -> child personIds
  personLevel: Map<string, number>; // personId -> generation rank (0-indexed)
  rootUnits: CoupleUnit[];
  warnings: string[];
}

/**
 * Chuẩn hóa dữ liệu đồ thị phả hệ:
 * - Kiểm tra tính duy nhất ID và loại bỏ cạnh rác
 * - Chống chu trình huyết thống (defensive cycle detection)
 * - Gán thứ bậc thế hệ (topological generation rank)
 * - Gom cụm vợ chồng (CoupleUnit) hỗ trợ đa thê/đa phu
 */
export function normalizeGenealogyGraph(
  rawPersons: GenealogyPerson[],
  rawSpouses: SpouseEdge[],
  rawParentLinks: ParentLink[],
): NormalizedGraph {
  const warnings: string[] = [];

  // 1. Lọc và lập chỉ mục Person
  const persons = new Map<string, GenealogyPerson>();
  for (const p of rawPersons) {
    if (!p || !p.id) continue;
    if (persons.has(p.id)) {
      warnings.push(`Trùng lặp personId: ${p.id}. Chỉ giữ bản ghi đầu tiên.`);
      continue;
    }
    persons.set(p.id, {
      ...p,
      generation: Number.isFinite(p.generation) ? p.generation : 1,
    });
  }

  // 2. Chuẩn hóa quan hệ vợ chồng (SPOUSE)
  const spousePairSet = new Set<string>();
  const validSpouses: SpouseEdge[] = [];
  const spouseAdj = new Map<string, Set<string>>();

  for (const s of rawSpouses) {
    if (!s || !s.partnerAId || !s.partnerBId) continue;
    if (s.partnerAId === s.partnerBId) {
      warnings.push(`Bỏ qua quan hệ tự kết hôn: ${s.partnerAId}`);
      continue;
    }
    if (!persons.has(s.partnerAId) || !persons.has(s.partnerBId)) {
      warnings.push(`Bỏ qua quan hệ vợ chồng chứa person không tồn tại: ${s.partnerAId} - ${s.partnerBId}`);
      continue;
    }

    const pairKey = [s.partnerAId, s.partnerBId].sort().join(':');
    if (spousePairSet.has(pairKey)) {
      continue; // Deduplicate symmetric pair
    }
    spousePairSet.add(pairKey);
    validSpouses.push(s);

    if (!spouseAdj.has(s.partnerAId)) spouseAdj.set(s.partnerAId, new Set());
    if (!spouseAdj.has(s.partnerBId)) spouseAdj.set(s.partnerBId, new Set());
    spouseAdj.get(s.partnerAId)!.add(s.partnerBId);
    spouseAdj.get(s.partnerBId)!.add(s.partnerAId);
  }

  // 3. Chuẩn hóa quan hệ cha-con (PARENT_CHILD) & Defensive Cycle Break
  const parentChildSet = new Set<string>();
  const parentToChildren = new Map<string, string[]>();
  const childToParents = new Map<string, string[]>();
  const validParentLinks: ParentLink[] = [];

  for (const l of rawParentLinks) {
    if (!l || !l.parentId || !l.childId) continue;
    if (l.parentId === l.childId) {
      warnings.push(`Bỏ qua quan hệ cha con tự thân: ${l.parentId}`);
      continue;
    }
    if (!persons.has(l.parentId) || !persons.has(l.childId)) {
      warnings.push(`Bỏ qua quan hệ cha con chứa person không tồn tại: ${l.parentId} -> ${l.childId}`);
      continue;
    }
    const key = `${l.parentId}>${l.childId}`;
    if (parentChildSet.has(key)) continue;

    parentChildSet.add(key);
    validParentLinks.push(l);

    const children = parentToChildren.get(l.parentId) ?? [];
    children.push(l.childId);
    parentToChildren.set(l.parentId, children);

    const parents = childToParents.get(l.childId) ?? [];
    parents.push(l.parentId);
    childToParents.set(l.childId, parents);
  }

  // Cycle check dùng thuật toán Kahn / DFS
  const safeParentLinks: ParentLink[] = [];
  const inDegree = new Map<string, number>();
  for (const id of persons.keys()) inDegree.set(id, 0);
  for (const l of validParentLinks) {
    inDegree.set(l.childId, (inDegree.get(l.childId) ?? 0) + 1);
  }

  // Kiểm tra chu trình bằng cách duyệt Topological
  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }
  let visitedCount = 0;
  const tempAdj = new Map<string, string[]>();
  for (const l of validParentLinks) {
    const list = tempAdj.get(l.parentId) ?? [];
    list.push(l.childId);
    tempAdj.set(l.parentId, list);
  }
  const tempInDegree = new Map(inDegree);
  while (queue.length > 0) {
    const u = queue.shift()!;
    visitedCount++;
    for (const v of tempAdj.get(u) ?? []) {
      const d = (tempInDegree.get(v) ?? 1) - 1;
      tempInDegree.set(v, d);
      if (d === 0) queue.push(v);
    }
  }

  if (visitedCount < persons.size && validParentLinks.length > 0) {
    // Có chu trình: Loại bỏ cạnh gây chu trình một cách an toàn
    warnings.push('Phát hiện chu trình huyết thống trong dữ liệu; áp dụng ngắt chu trình phòng vệ.');
    // Lọc cạnh hợp lệ đảm bảo DAG
    const safeParentToChild = new Map<string, string[]>();
    const safeChildToParents = new Map<string, string[]>();
    const visited = new Set<string>();
    const inStack = new Set<string>();

    const dfs = (u: string) => {
      visited.add(u);
      inStack.add(u);
      for (const v of parentToChildren.get(u) ?? []) {
        if (!visited.has(v)) {
          safeParentLinks.push({ id: `pl_${u}_${v}`, parentId: u, childId: v });
          const cl = safeParentToChild.get(u) ?? [];
          cl.push(v);
          safeParentToChild.set(u, cl);
          const pl = safeChildToParents.get(v) ?? [];
          pl.push(u);
          safeChildToParents.set(v, pl);
          dfs(v);
        } else if (inStack.has(v)) {
          warnings.push(`Ngắt cạnh tạo chu trình: ${u} -> ${v}`);
        } else {
          // Cross/forward edge hợp lệ trong DAG
          safeParentLinks.push({ id: `pl_${u}_${v}`, parentId: u, childId: v });
          const cl = safeParentToChild.get(u) ?? [];
          cl.push(v);
          safeParentToChild.set(u, cl);
          const pl = safeChildToParents.get(v) ?? [];
          pl.push(u);
          safeChildToParents.set(v, pl);
        }
      }
      inStack.delete(u);
    };

    for (const id of persons.keys()) {
      if (!visited.has(id)) dfs(id);
    }

    parentToChildren.clear();
    childToParents.clear();
    for (const [k, v] of safeParentToChild) parentToChildren.set(k, v);
    for (const [k, v] of safeChildToParents) childToParents.set(k, v);
  } else {
    safeParentLinks.push(...validParentLinks);
  }

  // 4. Tính toán Topological Generation Rank cho từng Person
  // rank(child) >= max(rank(parent)) + 1
  // rank(spouseA) == rank(spouseB)
  const personLevel = new Map<string, number>();

  // Khởi tạo rank dựa trên person.generation hoặc 0
  const minDbGen = Math.min(...Array.from(persons.values()).map((p) => p.generation || 1), 1);
  for (const [id, p] of persons.entries()) {
    personLevel.set(id, Math.max(0, (p.generation || 1) - minDbGen));
  }

  // Lặp hội tụ ràng buộc quan hệ cha-con và vợ chồng
  const MAX_ROUNDS = Math.max(16, persons.size * 2);
  for (let r = 0; r < MAX_ROUNDS; r++) {
    let changed = false;

    // Ràng buộc cha con
    for (const [childId, parents] of childToParents.entries()) {
      let maxParentLevel = -1;
      for (const pId of parents) {
        maxParentLevel = Math.max(maxParentLevel, personLevel.get(pId) ?? 0);
      }
      const curChildLevel = personLevel.get(childId) ?? 0;
      if (maxParentLevel + 1 > curChildLevel) {
        personLevel.set(childId, maxParentLevel + 1);
        changed = true;
      }
    }

    // Ràng buộc vợ chồng: cùng thế hệ
    for (const s of validSpouses) {
      const la = personLevel.get(s.partnerAId) ?? 0;
      const lb = personLevel.get(s.partnerBId) ?? 0;
      if (la !== lb) {
        const maxL = Math.max(la, lb);
        personLevel.set(s.partnerAId, maxL);
        personLevel.set(s.partnerBId, maxL);
        changed = true;
      }
    }

    if (!changed) break;
  }

  // 5. Gom cụm vợ chồng thành CoupleUnit (hỗ trợ Multiple Spouses)
  // Nhóm các spouse có cùng generation level
  const visitedForUnits = new Set<string>();
  const units: CoupleUnit[] = [];
  const personToUnit = new Map<string, CoupleUnit>();

  for (const personId of persons.keys()) {
    if (visitedForUnits.has(personId)) continue;

    // Tìm tất cả các người trong cụm kết hôn liên thông ở cùng level
    const cluster: string[] = [];
    const queue = [personId];
    visitedForUnits.add(personId);
    const targetLevel = personLevel.get(personId) ?? 0;

    while (queue.length > 0) {
      const cur = queue.shift()!;
      cluster.push(cur);

      const spouses = spouseAdj.get(cur);
      if (spouses) {
        for (const sp of spouses) {
          if (!visitedForUnits.has(sp) && (personLevel.get(sp) ?? 0) === targetLevel) {
            visitedForUnits.add(sp);
            queue.push(sp);
          }
        }
      }
    }

    // Sắp xếp thứ tự trong cluster nếu có multiple spouses:
    // Người có số hôn phối nhiều nhất (trọng tâm) đứng giữa: ví dụ [Vợ1, Chồng, Vợ2]
    if (cluster.length > 2) {
      // Đếm số liên kết hôn phối trong cụm
      const degree = new Map<string, number>();
      for (const id of cluster) {
        const partners = spouseAdj.get(id);
        let d = 0;
        if (partners) {
          for (const p of partners) {
            if (cluster.includes(p)) d++;
          }
        }
        degree.set(id, d);
      }
      // Sắp xếp người có degree cao nhất ở trung tâm
      const central = cluster.reduce((best, id) =>
        (degree.get(id) ?? 0) > (degree.get(best) ?? 0) ? id : best
      );
      const partners = cluster.filter((id) => id !== central);
      // Chia đôi các đối tác sang 2 bên
      const left: string[] = [];
      const right: string[] = [];
      partners.forEach((p, idx) => {
        if (idx % 2 === 0) left.push(p);
        else right.push(p);
      });
      cluster.length = 0;
      cluster.push(...left.reverse(), central, ...right);
    }

    const unitId = 'u_' + cluster.join('_');
    const unit: CoupleUnit = {
      id: unitId,
      personIds: cluster,
      generation: targetLevel,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    };

    units.push(unit);
    for (const pid of cluster) {
      personToUnit.set(pid, unit);
    }
  }

  // 6. Xây dựng đồ thị giữa các CoupleUnit
  const unitChildren = new Map<string, string[]>();
  const unitParents = new Map<string, string[]>();
  const unitChildSet = new Set<string>();

  for (const l of safeParentLinks) {
    const pUnit = personToUnit.get(l.parentId);
    const cUnit = personToUnit.get(l.childId);
    if (!pUnit || !cUnit || pUnit.id === cUnit.id) continue;

    const key = `${pUnit.id}>${cUnit.id}`;
    if (!unitChildSet.has(key)) {
      unitChildSet.add(key);

      const cl = unitChildren.get(pUnit.id) ?? [];
      cl.push(cUnit.id);
      unitChildren.set(pUnit.id, cl);

      const pl = unitParents.get(cUnit.id) ?? [];
      pl.push(pUnit.id);
      unitParents.set(cUnit.id, pl);
    }
  }

  // 7. Xác định root units (các đơn vị không có parent unit nào)
  const rootUnits = units.filter((u) => {
    const parents = unitParents.get(u.id);
    return !parents || parents.length === 0;
  });

  return {
    persons,
    spouses: validSpouses,
    parentLinks: safeParentLinks,
    units,
    personToUnit,
    unitChildren,
    unitParents,
    childToParents,
    parentToChildren,
    personLevel,
    rootUnits,
    warnings,
  };
}
