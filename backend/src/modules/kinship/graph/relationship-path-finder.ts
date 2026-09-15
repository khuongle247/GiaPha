import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  PersonNode,
  RelationshipEdge,
  CanonicalRelationPath,
} from '../types/kinship.types';

export class FamilyTreeGraph {
  public personMap = new Map<string, PersonNode>();
  public parentOf = new Map<string, Set<string>>(); // childId -> Set<parentId>
  public childrenOf = new Map<string, Set<string>>(); // parentId -> Set<childId>
  public spousesOf = new Map<string, Set<string>>(); // personId -> Set<spouseId>

  constructor(
    public readonly familyTreeId: string,
    persons: PersonNode[],
    relationships: RelationshipEdge[],
  ) {
    for (const p of persons) {
      this.personMap.set(p.id, p);
      this.parentOf.set(p.id, new Set());
      this.childrenOf.set(p.id, new Set());
      this.spousesOf.set(p.id, new Set());
    }

    for (const r of relationships) {
      if (r.type === 'PARENT_CHILD' && r.parentId && r.childId) {
        if (this.personMap.has(r.parentId) && this.personMap.has(r.childId)) {
          this.parentOf.get(r.childId)?.add(r.parentId);
          this.childrenOf.get(r.parentId)?.add(r.childId);
        }
      } else if (r.type === 'SPOUSE' && r.partnerAId && r.partnerBId) {
        if (this.personMap.has(r.partnerAId) && this.personMap.has(r.partnerBId)) {
          this.spousesOf.get(r.partnerAId)?.add(r.partnerBId);
          this.spousesOf.get(r.partnerBId)?.add(r.partnerAId);
        }
      }
    }
  }

  getPerson(id: string): PersonNode | undefined {
    return this.personMap.get(id);
  }

  getParents(id: string): PersonNode[] {
    const parentIds = this.parentOf.get(id);
    if (!parentIds) return [];
    return Array.from(parentIds)
      .map((pId) => this.personMap.get(pId))
      .filter((p): p is PersonNode => p !== undefined);
  }

  getChildren(id: string): PersonNode[] {
    const childIds = this.childrenOf.get(id);
    if (!childIds) return [];
    return Array.from(childIds)
      .map((cId) => this.personMap.get(cId))
      .filter((c): c is PersonNode => c !== undefined);
  }

  getSpouses(id: string): PersonNode[] {
    const spouseIds = this.spousesOf.get(id);
    if (!spouseIds) return [];
    return Array.from(spouseIds)
      .map((sId) => this.personMap.get(sId))
      .filter((s): s is PersonNode => s !== undefined);
  }

  /**
   * Tìm nhóm anh chị em của một người.
   * Định nghĩa sibling: chia sẻ ít nhất một cha hoặc mẹ, loại trừ chính người đó.
   */
  getSiblings(id: string): {
    targetNode: PersonNode;
    fullSiblings: PersonNode[];
    halfSiblings: PersonNode[];
    allSiblings: PersonNode[];
    commonParentMap: Map<string, string[]>; // siblingId -> commonParentIds
  } {
    const person = this.personMap.get(id);
    const parents = this.getParents(id);
    const parentSet = new Set(parents.map((p) => p.id));

    if (!person || parents.length === 0) {
      return {
        targetNode: person!,
        fullSiblings: [],
        halfSiblings: [],
        allSiblings: [],
        commonParentMap: new Map(),
      };
    }

    const siblingMap = new Map<string, PersonNode>();
    const commonParentMap = new Map<string, string[]>();

    for (const parent of parents) {
      for (const child of this.getChildren(parent.id)) {
        if (child.id === id) continue;
        siblingMap.set(child.id, child);

        const currentCommons = commonParentMap.get(child.id) || [];
        if (!currentCommons.includes(parent.id)) {
          currentCommons.push(parent.id);
        }
        commonParentMap.set(child.id, currentCommons);
      }
    }

    const fullSiblings: PersonNode[] = [];
    const halfSiblings: PersonNode[] = [];
    const allSiblings = Array.from(siblingMap.values());

    for (const sib of allSiblings) {
      const sibParents = this.parentOf.get(sib.id) || new Set();
      let isFull = false;

      if (parentSet.size >= 2) {
        // Có chung cả 2 cha mẹ
        let matchCount = 0;
        for (const pId of parentSet) {
          if (sibParents.has(pId)) matchCount++;
        }
        if (matchCount >= 2) isFull = true;
      } else if (parentSet.size === 1) {
        // Chỉ biết 1 cha hoặc mẹ, nếu sibling cũng chỉ có cha/mẹ đó (hoặc chia sẻ)
        if (sibParents.size === 1) isFull = true;
      }

      if (isFull) {
        fullSiblings.push(sib);
      } else {
        halfSiblings.push(sib);
      }
    }

    return {
      targetNode: person,
      fullSiblings,
      halfSiblings,
      allSiblings,
      commonParentMap,
    };
  }

  /**
   * Thuật toán BFS tìm tất cả các đường đi ngắn nhất giữa Viewer và Target.
   * - Có visited Set và MAX_DEPTH = 6 chống infinite loop.
   * - Hỗ trợ phát hiện đa đường đi (multi-path) để xử lý AMBIGUOUS.
   */
  findShortestPaths(
    viewerId: string,
    targetId: string,
    maxDepth = 6,
  ): CanonicalRelationPath[] {
    const viewer = this.personMap.get(viewerId);
    const target = this.personMap.get(targetId);
    if (!viewer || !target) return [];

    if (viewerId === targetId) {
      return [
        {
          viewerId,
          targetId,
          pathPersons: [viewer],
          pathEdges: [],
          description: 'SELF',
        },
      ];
    }

    type BFSQueueItem = {
      currentId: string;
      pathNodeIds: string[];
      pathEdges: ('PARENT' | 'CHILD' | 'SPOUSE')[];
    };

    const queue: BFSQueueItem[] = [
      {
        currentId: viewerId,
        pathNodeIds: [viewerId],
        pathEdges: [],
      },
    ];

    // Khoảng cách ngắn nhất tới mỗi node để cho phép tìm mọi đường đi có cùng độ dài ngắn nhất
    const distanceMap = new Map<string, number>();
    distanceMap.set(viewerId, 0);

    let shortestLength: number | null = null;
    const foundPaths: BFSQueueItem[] = [];

    while (queue.length > 0) {
      const current = queue.shift()!;
      const currentDist = current.pathEdges.length;

      if (shortestLength !== null && currentDist >= shortestLength) {
        // Nếu đã tìm thấy đường đi ngắn nhất và đang duyệt qua mức sâu hơn, bỏ qua
        continue;
      }

      if (currentDist >= maxDepth) {
        continue;
      }

      // 1. Nhánh UP: Đi lên cha mẹ
      const parents = this.parentOf.get(current.currentId) || new Set();
      for (const pId of parents) {
        if (current.pathNodeIds.includes(pId)) continue; // Chống lặp ngược trên chính path này
        const nextDist = currentDist + 1;
        const recordedDist = distanceMap.get(pId);

        if (recordedDist === undefined || recordedDist >= nextDist) {
          distanceMap.set(pId, nextDist);
          const nextItem: BFSQueueItem = {
            currentId: pId,
            pathNodeIds: [...current.pathNodeIds, pId],
            pathEdges: [...current.pathEdges, 'PARENT'],
          };

          if (pId === targetId) {
            shortestLength = nextDist;
            foundPaths.push(nextItem);
          } else {
            queue.push(nextItem);
          }
        }
      }

      // 2. Nhánh DOWN: Đi xuống con cái
      const children = this.childrenOf.get(current.currentId) || new Set();
      for (const cId of children) {
        if (current.pathNodeIds.includes(cId)) continue;
        const nextDist = currentDist + 1;
        const recordedDist = distanceMap.get(cId);

        if (recordedDist === undefined || recordedDist >= nextDist) {
          distanceMap.set(cId, nextDist);
          const nextItem: BFSQueueItem = {
            currentId: cId,
            pathNodeIds: [...current.pathNodeIds, cId],
            pathEdges: [...current.pathEdges, 'CHILD'],
          };

          if (cId === targetId) {
            shortestLength = nextDist;
            foundPaths.push(nextItem);
          } else {
            queue.push(nextItem);
          }
        }
      }

      // 3. Nhánh ACROSS: Đi ngang phối ngẫu (SPOUSE)
      const spouses = this.spousesOf.get(current.currentId) || new Set();
      for (const spId of spouses) {
        if (current.pathNodeIds.includes(spId)) continue;
        const nextDist = currentDist + 1;
        const recordedDist = distanceMap.get(spId);

        if (recordedDist === undefined || recordedDist >= nextDist) {
          distanceMap.set(spId, nextDist);
          const nextItem: BFSQueueItem = {
            currentId: spId,
            pathNodeIds: [...current.pathNodeIds, spId],
            pathEdges: [...current.pathEdges, 'SPOUSE'],
          };

          if (spId === targetId) {
            shortestLength = nextDist;
            foundPaths.push(nextItem);
          } else {
            queue.push(nextItem);
          }
        }
      }
    }

    return foundPaths.map((fp) => ({
      viewerId,
      targetId,
      pathPersons: fp.pathNodeIds.map((id) => this.personMap.get(id)!),
      pathEdges: fp.pathEdges,
      description: fp.pathEdges.join(' -> '),
    }));
  }
}

@Injectable()
export class RelationshipPathFinder {
  constructor(private prisma: PrismaService) {}

  /**
   * Tải đồ thị phả hệ 1 lần duy nhất trong memory cho toàn bộ cây (0 N+1 query).
   */
  async loadGraph(familyTreeId: string): Promise<FamilyTreeGraph> {
    const [persons, relationships] = await Promise.all([
      this.prisma.person.findMany({
        where: { familyTreeId },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          gender: true,
          birthOrder: true,
          generation: true,
          birthDate: true,
          deathDate: true,
          familyTreeId: true,
        },
      }),
      this.prisma.relationship.findMany({
        where: { familyTreeId },
        select: {
          id: true,
          type: true,
          parentId: true,
          childId: true,
          partnerAId: true,
          partnerBId: true,
        },
      }),
    ]);

    return new FamilyTreeGraph(familyTreeId, persons as PersonNode[], relationships as RelationshipEdge[]);
  }
}
