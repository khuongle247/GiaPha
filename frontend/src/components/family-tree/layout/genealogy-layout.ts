import {
  GenealogyPerson,
  SpouseEdge,
  ParentLink,
  LayoutOptions,
  LayoutResult,
  LayoutNode,
  LayoutEdge,
  CoupleUnit,
} from './types';
import { normalizeGenealogyGraph, NormalizedGraph } from './genealogy-graph';

const DEFAULT_OPTIONS: Required<LayoutOptions> = {
  cardWidth: 140,
  cardHeight: 54,
  coupleGap: 16,
  siblingGap: 48,
  generationGap: 80,
  rootGap: 80,
};

interface SubtreeMetrics {
  width: number;
  leftOffset: number; // offset from unit center to left bounding edge
  rightOffset: number; // offset from unit center to right bounding edge
}

/**
 * Thuật toán tính toán bố cục phả hệ chuẩn hóa (Genealogy Layout Engine):
 * 1. Chuẩn hóa đồ thị (DAG, chống chu trình, phân cấp thế hệ, gom cụm vợ chồng)
 * 2. Tính kích thước hộp bao (bounding box) thực tế cho từng cụm đơn và cụm vợ chồng
 * 3. Bố cục cây con (Subtree bottom-up sizing + top-down placement)
 * 4. Phân bổ đa gốc (Multi-root adaptive spacing theo bounding box động)
 * 5. Quét giải tỏa va chạm ngang (Horizontal collision relaxation pass)
 * 6. Định tuyến đường nối quan hệ huyết thống và hôn phối chính xác
 */
export function buildGenealogyLayout(
  rawPersons: GenealogyPerson[],
  rawSpouses: SpouseEdge[],
  rawParentLinks: ParentLink[],
  options?: LayoutOptions,
): LayoutResult {
  const opts: Required<LayoutOptions> = { ...DEFAULT_OPTIONS, ...options };
  const graph: NormalizedGraph = normalizeGenealogyGraph(rawPersons, rawSpouses, rawParentLinks);

  const {
    persons,
    spouses,
    parentLinks,
    units,
    unitChildren,
    unitParents,
    childToParents,
    warnings,
  } = graph;

  if (persons.size === 0) {
    return {
      nodes: [],
      units: [],
      edges: [],
      bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 },
      warnings,
    };
  }

  // 1. Tính toán kích thước cho từng CoupleUnit
  const unitById = new Map<string, CoupleUnit>();
  for (const u of units) {
    const k = u.personIds.length;
    u.width = k * opts.cardWidth + Math.max(0, k - 1) * opts.coupleGap;
    u.height = opts.cardHeight;
    u.y = u.generation * (opts.cardHeight + opts.generationGap);
    unitById.set(u.id, u);
  }

  // 2. Chia thành các thành phần liên thông (Connected Components)
  // Xây dựng adjacency vô hướng giữa các unit để tìm các cây/cụm độc lập
  const unitAdj = new Map<string, Set<string>>();
  for (const u of units) unitAdj.set(u.id, new Set());
  for (const [pId, children] of unitChildren.entries()) {
    for (const cId of children) {
      unitAdj.get(pId)?.add(cId);
      unitAdj.get(cId)?.add(pId);
    }
  }

  const visitedComponents = new Set<string>();
  const components: CoupleUnit[][] = [];

  for (const u of units) {
    if (visitedComponents.has(u.id)) continue;
    const comp: CoupleUnit[] = [];
    const queue = [u.id];
    visitedComponents.add(u.id);

    while (queue.length > 0) {
      const curId = queue.shift()!;
      const curUnit = unitById.get(curId)!;
      comp.push(curUnit);

      for (const neighbor of unitAdj.get(curId) ?? []) {
        if (!visitedComponents.has(neighbor)) {
          visitedComponents.add(neighbor);
          queue.push(neighbor);
        }
      }
    }
    components.push(comp);
  }

  // Sắp xếp các component: các component có root generation nhỏ hơn lên trước
  components.sort((a, b) => {
    const minGenA = Math.min(...a.map((u) => u.generation));
    const minGenB = Math.min(...b.map((u) => u.generation));
    return minGenA - minGenB;
  });

  // 3. Bố cục từng component độc lập
  let currentTreeStartX = 0;

  for (const comp of components) {
    const compUnitIds = new Set(comp.map((u) => u.id));

    // Tìm các roots trong component này (các unit không có parent bên trong component)
    const compRoots = comp.filter((u) => {
      const parents = unitParents.get(u.id) ?? [];
      return parents.filter((p) => compUnitIds.has(p)).length === 0;
    });

    // Nếu không tìm thấy root (ví dụ chu trình bất thường), lấy các unit có generation nhỏ nhất
    if (compRoots.length === 0) {
      const minGen = Math.min(...comp.map((u) => u.generation));
      compRoots.push(...comp.filter((u) => u.generation === minGen));
    }

    // Gán cây chính cho DAG: Mỗi child chỉ chọn 1 primary parent để tính cây khung
    const primaryParent = new Map<string, string>();
    const treeChildren = new Map<string, string[]>();
    for (const u of comp) treeChildren.set(u.id, []);

    const assignedToTree = new Set<string>();
    const treeRoots: string[] = [];

    for (const r of compRoots) {
      treeRoots.push(r.id);
      assignedToTree.add(r.id);
    }

    // BFS từ roots để gán cây khung
    const bfsQueue = [...treeRoots];
    while (bfsQueue.length > 0) {
      const pId = bfsQueue.shift()!;
      for (const cId of unitChildren.get(pId) ?? []) {
        if (compUnitIds.has(cId) && !assignedToTree.has(cId)) {
          assignedToTree.add(cId);
          primaryParent.set(cId, pId);
          treeChildren.get(pId)!.push(cId);
          bfsQueue.push(cId);
        }
      }
    }

    // Thêm các unit còn sót vào cây
    for (const u of comp) {
      if (!assignedToTree.has(u.id)) {
        treeRoots.push(u.id);
        assignedToTree.add(u.id);
      }
    }

    // Tính toán độ rộng subtree (Bottom-up)
    const subtreeMetrics = new Map<string, SubtreeMetrics>();
    const calcMetrics = (nodeId: string, visited: Set<string>): SubtreeMetrics => {
      if (visited.has(nodeId)) {
        const u = unitById.get(nodeId)!;
        return { width: u.width, leftOffset: u.width / 2, rightOffset: u.width / 2 };
      }
      visited.add(nodeId);

      const u = unitById.get(nodeId)!;
      const children = treeChildren.get(nodeId) ?? [];

      if (children.length === 0) {
        const m: SubtreeMetrics = {
          width: u.width,
          leftOffset: u.width / 2,
          rightOffset: u.width / 2,
        };
        subtreeMetrics.set(nodeId, m);
        return m;
      }

      const childMetrics = children.map((c) => calcMetrics(c, visited));
      let totalChildrenWidth = 0;
      childMetrics.forEach((cm, i) => {
        totalChildrenWidth += cm.width;
        if (i < childMetrics.length - 1) totalChildrenWidth += opts.siblingGap;
      });

      const fullWidth = Math.max(u.width, totalChildrenWidth);
      const m: SubtreeMetrics = {
        width: fullWidth,
        leftOffset: fullWidth / 2,
        rightOffset: fullWidth / 2,
      };
      subtreeMetrics.set(nodeId, m);
      return m;
    };

    const visitedForMetrics = new Set<string>();
    for (const rId of treeRoots) {
      calcMetrics(rId, visitedForMetrics);
    }

    // Đặt vị trí X cho cây khung (Top-down)
    const placeTree = (
      nodeId: string,
      centerX: number,
      visited: Set<string>,
    ) => {
      if (visited.has(nodeId)) return;
      visited.add(nodeId);

      const u = unitById.get(nodeId)!;
      u.x = centerX - u.width / 2;

      const children = treeChildren.get(nodeId) ?? [];
      if (children.length === 0) return;

      const childMetrics = children.map((c) => subtreeMetrics.get(c)!);
      let totalChildrenWidth = 0;
      childMetrics.forEach((cm, i) => {
        totalChildrenWidth += cm.width;
        if (i < childMetrics.length - 1) totalChildrenWidth += opts.siblingGap;
      });

      let curLeft = centerX - totalChildrenWidth / 2;
      children.forEach((cId, i) => {
        const cm = childMetrics[i];
        const childCenterX = curLeft + cm.width / 2;
        placeTree(cId, childCenterX, visited);
        curLeft += cm.width + opts.siblingGap;
      });
    };

    let compRootLeft = currentTreeStartX;
    const visitedForPlace = new Set<string>();
    for (const rId of treeRoots) {
      const rm = subtreeMetrics.get(rId)!;
      const rootCenterX = compRootLeft + rm.width / 2;
      placeTree(rId, rootCenterX, visitedForPlace);
      compRootLeft += rm.width + opts.siblingGap;
    }

    // Quét giải tỏa va chạm ngang bên trong component (Horizontal relaxation pass)
    // Gom các unit theo generation
    const unitsByGen = new Map<number, CoupleUnit[]>();
    for (const u of comp) {
      const list = unitsByGen.get(u.generation) ?? [];
      list.push(u);
      unitsByGen.set(u.generation, list);
    }

    for (const [, genUnits] of unitsByGen.entries()) {
      genUnits.sort((a, b) => a.x - b.x);
      for (let i = 0; i < genUnits.length - 1; i++) {
        const leftU = genUnits[i];
        const rightU = genUnits[i + 1];
        const minAllowedX = leftU.x + leftU.width + opts.siblingGap;
        if (rightU.x < minAllowedX) {
          const shift = minAllowedX - rightU.x;
          // Dịch chuyển rightU và tất cả các node bên phải trên cùng gen
          for (let j = i + 1; j < genUnits.length; j++) {
            genUnits[j].x += shift;
          }
        }
      }
    }

    // Tính toán bounding box của component này để dịch tiếp cho root/component kế tiếp
    let compMinX = Infinity;
    let compMaxX = -Infinity;
    for (const u of comp) {
      compMinX = Math.min(compMinX, u.x);
      compMaxX = Math.max(compMaxX, u.x + u.width);
    }

    // Đảm bảo compMinX >= currentTreeStartX
    if (compMinX < currentTreeStartX) {
      const shift = currentTreeStartX - compMinX;
      for (const u of comp) u.x += shift;
      compMinX += shift;
      compMaxX += shift;
    }

    currentTreeStartX = compMaxX + opts.rootGap;
  }

  // 4. Giải tỏa va chạm toàn cục lần cuối giữa tất cả các units
  // Đảm bảo ở mọi generation row, không có bất kỳ 2 unit nào va chạm nhau
  const allUnitsByGen = new Map<number, CoupleUnit[]>();
  for (const u of units) {
    const list = allUnitsByGen.get(u.generation) ?? [];
    list.push(u);
    allUnitsByGen.set(u.generation, list);
  }

  for (const [, genUnits] of allUnitsByGen.entries()) {
    genUnits.sort((a, b) => a.x - b.x);
    for (let i = 0; i < genUnits.length - 1; i++) {
      const leftU = genUnits[i];
      const rightU = genUnits[i + 1];
      const minAllowedX = leftU.x + leftU.width + opts.siblingGap;
      if (rightU.x < minAllowedX) {
        const shift = minAllowedX - rightU.x;
        for (let j = i + 1; j < genUnits.length; j++) {
          genUnits[j].x += shift;
        }
      }
    }
  }

  // 5. Tính toán tọa độ chi tiết cho từng thẻ cá nhân (LayoutNode)
  const nodeMap = new Map<string, LayoutNode>();
  const nodes: LayoutNode[] = [];

  for (const u of units) {
    u.personIds.forEach((pId, idx) => {
      const person = persons.get(pId)!;
      const cardX = u.x + idx * (opts.cardWidth + opts.coupleGap);
      const cardY = u.y;

      const node: LayoutNode = {
        person,
        unitId: u.id,
        x: cardX,
        y: cardY,
        width: opts.cardWidth,
        height: opts.cardHeight,
        centerX: cardX + opts.cardWidth / 2,
        centerY: cardY + opts.cardHeight / 2,
      };

      nodes.push(node);
      nodeMap.set(pId, node);
    });
  }

  // 6. Tạo danh sách các đường nối quan hệ (LayoutEdge)
  const edges: LayoutEdge[] = [];

  // A. Quan hệ hôn phối (SPOUSE)
  for (const s of spouses) {
    const nodeA = nodeMap.get(s.partnerAId);
    const nodeB = nodeMap.get(s.partnerBId);
    if (!nodeA || !nodeB) continue;

    // Xác định thẻ bên trái và bên phải
    const leftNode = nodeA.centerX <= nodeB.centerX ? nodeA : nodeB;
    const rightNode = nodeA.centerX <= nodeB.centerX ? nodeB : nodeA;

    const fromX = leftNode.x + leftNode.width;
    const fromY = leftNode.centerY;
    const toX = rightNode.x;
    const toY = rightNode.centerY;

    edges.push({
      id: `spouse_${s.id}`,
      type: 'SPOUSE',
      fromPersonId: leftNode.person.id,
      toPersonId: rightNode.person.id,
      fromX,
      fromY,
      toX,
      toY,
      pathD: `M${fromX},${fromY} L${toX},${toY}`,
      label: '⚭',
      parentKind: null,
    });
  }

  // B. Quan hệ cha-con (PARENT_CHILD)
  // Gom các cha mẹ của cùng 1 con để vẽ nhánh hợp lý
  const processedChildLinks = new Set<string>();

  for (const l of parentLinks) {
    if (processedChildLinks.has(l.id)) continue;
    processedChildLinks.add(l.id);

    const childNode = nodeMap.get(l.childId);
    const parentNode = nodeMap.get(l.parentId);
    if (!childNode || !parentNode) continue;

    const childParents = childToParents.get(l.childId) ?? [l.parentId];

    // Kiểm tra xem con có cả 2 cha mẹ trong cùng 1 CoupleUnit không
    let isCoupleParent = false;
    let otherParentNode: LayoutNode | null = null;

    if (childParents.length >= 2) {
      for (const otherPId of childParents) {
        if (otherPId !== l.parentId) {
          const otherNode = nodeMap.get(otherPId);
          if (otherNode && otherNode.unitId === parentNode.unitId) {
            isCoupleParent = true;
            otherParentNode = otherNode;
            break;
          }
        }
      }
    }

    let fromX: number;
    let fromY: number;

    if (isCoupleParent && otherParentNode) {
      // Xuất phát từ trung điểm giữa 2 thẻ vợ chồng
      fromX = (parentNode.centerX + otherParentNode.centerX) / 2;
      fromY = parentNode.y + parentNode.height;
    } else {
      // Xuất phát từ đáy thẻ của cha/mẹ đơn lẻ
      fromX = parentNode.centerX;
      fromY = parentNode.y + parentNode.height;
    }

    const toX = childNode.centerX;
    const toY = childNode.y;
    const midY = (fromY + toY) / 2;

    const pathD = `M${fromX},${fromY} V${midY} H${toX} V${toY}`;

    edges.push({
      id: `pc_${l.id}`,
      type: 'PARENT_CHILD',
      parentId: l.parentId,
      childId: l.childId,
      fromX,
      fromY,
      toX,
      toY,
      pathD,
      label: null,
      parentKind: l.parentKind,
    });
  }

  // 7. Tính bounding box toàn cục
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const n of nodes) {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + n.width);
    maxY = Math.max(maxY, n.y + n.height);
  }

  const bounds = {
    minX: Number.isFinite(minX) ? minX : 0,
    minY: Number.isFinite(minY) ? minY : 0,
    maxX: Number.isFinite(maxX) ? maxX : 0,
    maxY: Number.isFinite(maxY) ? maxY : 0,
    width: Number.isFinite(maxX - minX) ? maxX - minX : 0,
    height: Number.isFinite(maxY - minY) ? maxY - minY : 0,
  };

  return {
    nodes,
    units,
    edges,
    bounds,
    warnings,
  };
}
