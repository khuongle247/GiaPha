import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../common/audit/audit.service';
import { CreateRelationshipDto } from './dto/relationship.dto';

type Tx = Prisma.TransactionClient;

@Injectable()
export class RelationshipsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  /** Kiểm tra việc thêm cạnh parent→child có tạo vòng huyết thống không */
  public async wouldCreateCycle(
    tx: Tx | PrismaService,
    ftId: string,
    newParentId: string,
    startingChildId: string,
  ): Promise<boolean> {
    const edges = await tx.relationship.findMany({
      where: { familyTreeId: ftId, type: 'PARENT_CHILD' },
      select: { parentId: true, childId: true },
    });
    const childToParents = new Map<string, string[]>();
    for (const e of edges) {
      if (!e.parentId || !e.childId) continue;
      const list = childToParents.get(e.childId) ?? [];
      list.push(e.parentId);
      childToParents.set(e.childId, list);
    }
    let frontier = [newParentId];
    const seen = new Set<string>();
    while (frontier.length) {
      const next: string[] = [];
      for (const id of frontier) {
        if (id === startingChildId) return true;
        if (seen.has(id)) continue;
        seen.add(id);
        for (const p of childToParents.get(id) ?? []) {
          if (!seen.has(p)) next.push(p);
        }
      }
      frontier = next;
    }
    return false;
  }

  /**
   * Tính lại generation toàn cây theo mô hình đa cha (Root-Offset DAG Model):
   * Node gốc (không có cha mẹ) giữ nguyên base generation do người dùng thiết lập;
   * Node con = max(gen(cha mẹ)) + 1 — lặp tới ổn định.
   */
  public async recomputeGenerations(tx: Tx | PrismaService, ftId: string): Promise<number> {
    const persons = await tx.person.findMany({
      where: { familyTreeId: ftId },
      select: { id: true, generation: true },
    });
    const edges = await tx.relationship.findMany({
      where: { familyTreeId: ftId, type: 'PARENT_CHILD' },
      select: { parentId: true, childId: true },
    });

    const gens = new Map<string, number>();
    const parents = new Map<string, string[]>();
    for (const e of edges) {
      if (!e.parentId || !e.childId) continue;
      const pl = parents.get(e.childId) ?? [];
      pl.push(e.parentId);
      parents.set(e.childId, pl);
    }

    // Node gốc (không có cha mẹ) giữ nguyên thế hệ do người dùng đặt (hoặc mặc định 1)
    for (const p of persons) {
      const hasParents = parents.has(p.id) && parents.get(p.id)!.length > 0;
      gens.set(p.id, hasParents ? 1 : (p.generation || 1));
    }

    const MAX_ROUNDS = Math.max(16, persons.length + 2);
    for (let round = 0; round < MAX_ROUNDS; round++) {
      let changed = 0;
      for (const [child, ps] of parents.entries()) {
        let maxParentGen = 0;
        for (const p of ps) {
          maxParentGen = Math.max(maxParentGen, gens.get(p) ?? 1);
        }
        const target = maxParentGen + 1;
        const current = gens.get(child) ?? 1;
        if (target !== current) {
          gens.set(child, target);
          changed++;
        }
      }
      if (!changed) break;
    }

    let updates = 0;
    for (const p of persons) {
      const target = gens.get(p.id) ?? 1;
      if (target !== p.generation) {
        await tx.person.update({
          where: { id: p.id },
          data: { generation: target },
          select: { id: true },
        });
        updates++;
      }
    }
    return updates;
  }

  async create(
    ftId: string,
    actor: { userId: string },
    ip: string | null,
    dto: CreateRelationshipDto,
  ) {
    if (dto.type === 'PARENT_CHILD') {
      if (!dto.parentId || !dto.childId) {
        throw new BadRequestException('Cần parentId và childId cho quan hệ cha–con');
      }
      if (dto.parentId === dto.childId) {
        throw new BadRequestException('Một người không thể là cha/mẹ của chính mình');
      }
    } else {
      if (!dto.partnerAId || !dto.partnerBId) {
        throw new BadRequestException('Cần partnerAId và partnerBId cho quan hệ vợ chồng');
      }
      if (dto.partnerAId === dto.partnerBId) {
        throw new BadRequestException('Không thể kết hai bản sao của cùng một nhân vật');
      }
    }

    // Chống cross-tenant: mọi endpoint phải thuộc cùng cây
    const involvedIds =
      dto.type === 'PARENT_CHILD'
        ? [dto.parentId!, dto.childId!]
        : [dto.partnerAId!, dto.partnerBId!];
    const found = await this.prisma.person.findMany({
      where: { id: { in: involvedIds }, familyTreeId: ftId },
      select: { id: true },
    });
    if (found.length !== involvedIds.length) {
      throw new NotFoundException(
        'Nhân vật không tồn tại hoặc không thuộc gia phả này',
      );
    }

    const rel = await this.prisma.$transaction(async (tx) => {
      if (dto.type === 'PARENT_CHILD') {
        if (await this.wouldCreateCycle(tx, ftId, dto.parentId!, dto.childId!)) {
          throw new BadRequestException(
            'Tạo quan hệ này sẽ tạo vòng tròn huyết thống (tham chiếu vòng)',
          );
        }
      } else if (dto.type === 'SPOUSE') {
        const existing = await tx.relationship.findFirst({
          where: {
            familyTreeId: ftId,
            type: 'SPOUSE',
            OR: [
              { partnerAId: dto.partnerAId, partnerBId: dto.partnerBId },
              { partnerAId: dto.partnerBId, partnerBId: dto.partnerAId },
            ],
          },
          select: { id: true },
        });
        if (existing) {
          throw new BadRequestException(
            'Quan hệ hôn phối giữa hai nhân vật này đã tồn tại trong gia phả',
          );
        }
      }
      try {
        return await tx.relationship.create({
          data: {
            familyTreeId: ftId,
            type: dto.type as never,
            parentKind:
              dto.type === 'PARENT_CHILD' ? dto.parentKind ?? 'BIOLOGICAL' : null,
            parentId: dto.type === 'PARENT_CHILD' ? dto.parentId : null,
            childId: dto.type === 'PARENT_CHILD' ? dto.childId : null,
            partnerAId: dto.type === 'SPOUSE' ? dto.partnerAId : null,
            partnerBId: dto.type === 'SPOUSE' ? dto.partnerBId : null,
            spouseStatus:
              dto.type === 'SPOUSE' ? (dto.spouseStatus ?? 'MARRIED') : 'MARRIED',
            marriedDate: dto.marriedDate ? new Date(dto.marriedDate) : null,
          },
        });
      } catch (e) {
        throw this.mapPrismaError(e);
      }
    });

    if (dto.type === 'PARENT_CHILD') {
      await this.prisma.$transaction(async (tx) => {
        await this.recomputeGenerations(tx, ftId);
      });
    }

    await this.audit.record({
      actorUserId: actor.userId,
      familyTreeId: ftId,
      action: 'RELATIONSHIP.CREATE',
      entityType: 'Relationship',
      entityId: rel.id,
      afterData: { ...dto },
      ip,
    });

    return rel;
  }

  async remove(ftId: string, rid: string, actor: { userId: string }, ip: string | null) {
    const before = await this.prisma.relationship.findFirst({
      where: { id: rid, familyTreeId: ftId },
    });
    if (!before) throw new NotFoundException('Quan hệ không tồn tại');

    await this.prisma.relationship.delete({ where: { id: rid } });

    if (before.type === 'PARENT_CHILD') {
      await this.prisma.$transaction(async (tx) => {
        await this.recomputeGenerations(tx, ftId);
      });
    }

    await this.audit.record({
      actorUserId: actor.userId,
      familyTreeId: ftId,
      action: 'RELATIONSHIP.DELETE',
      entityType: 'Relationship',
      entityId: rid,
      beforeData: {
        type: before.type,
        parentId: before.parentId,
        childId: before.childId,
        partnerAId: before.partnerAId,
        partnerBId: before.partnerBId,
      },
      ip,
    });

    return { message: 'Đã gỡ quan hệ' };
  }

  /** Dữ liệu phẳng chuẩn hóa để frontend vẽ cây top-down kiểu cặp đôi */
  async treeData(ftId: string, publicRead = false) {
    const tree = await this.prisma.familyTree.findFirst({
      where: { id: ftId, deletedAt: null },
      select: { settings: true },
    });
    const hideLiving = publicRead && ((tree?.settings as any)?.hideLivingDetails ?? true);

    const [nodes, edges] = await this.prisma.$transaction([
      this.prisma.person.findMany({
        where: { familyTreeId: ftId },
        orderBy: [{ generation: 'asc' }],
        select: {
          id: true,
          firstName: true,
          lastName: true,
          gender: true,
          birthDate: true,
          deathDate: true,
          avatar: true,
          generation: true,
          birthOrder: true,
          accountStatus: true,
          bio: true,
        },
      }),
      this.prisma.relationship.findMany({
        where: { familyTreeId: ftId },
        select: {
          id: true,
          type: true,
          parentKind: true,
          parentId: true,
          childId: true,
          partnerAId: true,
          partnerBId: true,
          spouseStatus: true,
        },
      }),
    ]);

    const safeNodes = hideLiving
      ? nodes.map((n) => (!n.deathDate ? { ...n, birthDate: null, avatar: null, bio: null } : n))
      : nodes;

    return {
      nodes: safeNodes,
      couples: edges.filter((e) => e.type === 'SPOUSE'),
      parentLinks: edges
        .filter((e) => e.type === 'PARENT_CHILD')
        .map((e) => ({
          id: e.id,
          parentId: e.parentId,
          childId: e.childId,
          parentKind: e.parentKind,
        })),
    };
  }

  private mapPrismaError(e: unknown): Error {
    if (
      typeof e === 'object' &&
      e !== null &&
      'code' in e &&
      (e as { code?: string }).code === 'P2002'
    ) {
      return new BadRequestException('Quan hệ này đã tồn tại');
    }
    throw e as Error;
  }
}
