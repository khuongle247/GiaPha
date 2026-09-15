import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../common/audit/audit.service';
import { RelationshipsService } from '../relationships/relationships.service';
import { CreatePersonDto, UpdatePersonDto } from './dto/person.dto';

export type ActorContext = {
  userId: string;
  role: string; // OWNER | ADMIN | EDITOR ...
  settings: Record<string, unknown>;
};

/** Chống lộ dữ liệu người sống ở chế độ xem công khai */
export function maskLivingPerson<
  T extends {
    birthDate: Date | null;
    deathDate: Date | null;
    bio: string | null;
    avatar: string | null;
  },
>(person: T) {
  if (!person.deathDate) {
    return {
      ...person,
      birthDate: null,
      bio: person.bio ? '' : null,
      avatar: null,
      isLiving: true,
    };
  }
  return { ...person, isLiving: false };
}

@Injectable()
export class PersonsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private relationshipsService: RelationshipsService,
  ) {}

  async create(
    ftId: string,
    actor: ActorContext,
    ip: string | null,
    dto: CreatePersonDto,
  ) {
    const tree = await this.prisma.familyTree.findFirst({
      where: { id: ftId, deletedAt: null },
      select: { surname: true },
    });
    if (!tree) throw new NotFoundException('Gia phả không tồn tại');

    // Thu thập danh sách cha/mẹ (hỗ trợ cả parentId và parentIds)
    const targetParentIds = Array.from(
      new Set([
        ...(dto.parentIds ?? []),
        ...(dto.parentId ? [dto.parentId] : []),
      ]),
    ).filter(Boolean);

    let generation = 1;
    let maxParentGen = 0;

    // Kiểm tra cha/mẹ thuộc cùng cây và tính generation ban đầu
    if (targetParentIds.length > 0) {
      const parents = await this.prisma.person.findMany({
        where: { id: { in: targetParentIds }, familyTreeId: ftId },
        select: { id: true, generation: true },
      });
      if (parents.length !== targetParentIds.length) {
        throw new BadRequestException(
          'Một hoặc nhiều cha/mẹ được chọn không thuộc gia phả này',
        );
      }
      maxParentGen = Math.max(...parents.map((p) => p.generation || 1));
      generation = maxParentGen + 1;
    }

    // Nếu người dùng chủ động chỉ định đời (generation)
    if (dto.generation !== undefined && dto.generation !== null) {
      if (targetParentIds.length > 0 && dto.generation <= maxParentGen) {
        throw new BadRequestException(
          `Thế hệ của con (Đời ${dto.generation}) phải lớn hơn thế hệ của cha/mẹ (Đời ${maxParentGen})`,
        );
      }
      generation = dto.generation;
    } else if (dto.spouseId && targetParentIds.length === 0) {
      const spouse = await this.prisma.person.findFirst({
        where: { id: dto.spouseId, familyTreeId: ftId },
        select: { id: true, generation: true },
      });
      if (!spouse) {
        throw new BadRequestException(
          'Người phối ngẫu được chọn không thuộc gia phả này',
        );
      }
      generation = spouse.generation || 1;
    }

    // Kiểm tra điều kiện tự gán (claimForMe)
    let claimingMember: any = null;
    if (dto.claimForMe) {
      claimingMember = await this.prisma.familyTreeMember.findUnique({
        where: { familyTreeId_userId: { familyTreeId: ftId, userId: actor.userId } },
      });
      if (!claimingMember || claimingMember.status !== 'ACTIVE') {
        throw new ForbiddenException('Bạn không phải thành viên hoạt động của gia phả này');
      }
      if (claimingMember.personId) {
        throw new ConflictException('Tài khoản của bạn đã được liên kết với một nhân vật trong gia phả');
      }
    }

    let createdPerson: any = null;
    try {
      createdPerson = await this.prisma.person.create({
        data: {
          familyTreeId: ftId,
          firstName: dto.firstName.trim(),
          lastName: dto.lastName?.trim() ?? tree.surname ?? null,
          gender: dto.gender as never,
          birthDate: dto.birthDate ? new Date(dto.birthDate) : null,
          deathDate: dto.deathDate ? new Date(dto.deathDate) : null,
          bio: dto.bio?.trim() ?? null,
          avatar: dto.avatar ?? null,
          generation,
          birthOrder: dto.birthOrder !== undefined ? dto.birthOrder : null,
          accountStatus: dto.claimForMe ? 'CLAIMED' : 'UNCLAIMED',
          createdByUserId: actor.userId,
        },
      });

      // Nếu chọn gán cho bản thân, liên kết membership với person mới
      if (dto.claimForMe && claimingMember) {
        await this.prisma.familyTreeMember.update({
          where: { id: claimingMember.id },
          data: { personId: createdPerson.id },
        });
      }

      // Tạo các quan hệ cha-con ủy quyền cho RelationshipsService
      for (const pId of targetParentIds) {
        await this.relationshipsService.create(
          ftId,
          { userId: actor.userId },
          ip,
          {
            type: 'PARENT_CHILD',
            parentKind: 'BIOLOGICAL',
            parentId: pId,
            childId: createdPerson.id,
          },
        );
      }

      // Tạo quan hệ vợ-chồng ủy quyền cho RelationshipsService (nếu có)
      if (dto.spouseId) {
        await this.relationshipsService.create(
          ftId,
          { userId: actor.userId },
          ip,
          {
            type: 'SPOUSE',
            partnerAId: createdPerson.id,
            partnerBId: dto.spouseId,
            spouseStatus: dto.spouseStatus ?? 'MARRIED',
            marriedDate: dto.marriedDate ?? null,
          },
        );
      }
    } catch (err) {
      // Đền bù rollback nếu tạo quan hệ hoặc claim thất bại
      if (createdPerson?.id) {
        if (dto.claimForMe && claimingMember?.id) {
          await this.prisma.familyTreeMember.update({
            where: { id: claimingMember.id },
            data: { personId: null },
          }).catch(() => {});
        }
        await this.prisma.relationship.deleteMany({
          where: {
            familyTreeId: ftId,
            OR: [
              { childId: createdPerson.id },
              { parentId: createdPerson.id },
              { partnerAId: createdPerson.id },
              { partnerBId: createdPerson.id },
            ],
          },
        }).catch(() => {});
        await this.prisma.person.delete({
          where: { id: createdPerson.id },
        }).catch(() => {});
      }
      throw err;
    }

    const finalPerson = await this.prisma.person.findUnique({
      where: { id: createdPerson.id },
    });

    await this.audit.record({
      actorUserId: actor.userId,
      familyTreeId: ftId,
      action: 'PERSON.CREATE',
      entityType: 'Person',
      entityId: finalPerson!.id,
      afterData: {
        firstName: finalPerson!.firstName,
        lastName: finalPerson!.lastName,
        generation: finalPerson!.generation,
        accountStatus: finalPerson!.accountStatus,
      },
      ip,
    });

    if (dto.claimForMe && claimingMember) {
      await this.audit.record({
        actorUserId: actor.userId,
        familyTreeId: ftId,
        action: 'MEMBER_PERSON.CLAIM',
        entityType: 'FamilyTreeMember',
        entityId: claimingMember.id,
        afterData: {
          personId: finalPerson!.id,
          personName: `${finalPerson!.lastName ?? ''} ${finalPerson!.firstName}`.trim(),
        },
        ip,
      });
    }

    return finalPerson;
  }

  async list(ftId: string, publicRead = false) {
    const tree = await this.prisma.familyTree.findFirst({
      where: { id: ftId, deletedAt: null },
      select: { settings: true },
    });
    const hideLiving = publicRead && ((tree?.settings as any)?.hideLivingDetails ?? true);

    const persons = await this.prisma.person.findMany({
      where: { familyTreeId: ftId },
      orderBy: [{ generation: 'asc' }, { firstName: 'asc' }],
      select: {
        id: true,
        firstName: true,
        lastName: true,
        gender: true,
        birthDate: true,
        deathDate: true,
        avatar: true,
        bio: true,
        generation: true,
        birthOrder: true,
        accountStatus: true,
        createdByUserId: true,
        relationshipsAsChild: {
          where: { type: 'PARENT_CHILD' },
          select: { id: true, parentId: true, parentKind: true },
        },
      },
    });

    if (hideLiving) {
      return persons.map((p) => maskLivingPerson(p));
    }
    return persons;
  }

  async search(ftId: string, q: string) {
    if (!q || q.trim().length < 1) return [];
    const term = q.trim();
    return this.prisma.person.findMany({
      where: {
        familyTreeId: ftId,
        OR: [
          { firstName: { contains: term, mode: 'insensitive' as Prisma.QueryMode } },
          { lastName: { contains: term, mode: 'insensitive' as Prisma.QueryMode } },
        ],
      },
      take: 20,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        gender: true,
        generation: true,
        birthOrder: true,
        deathDate: true,
      },
    });
  }

  async getOne(ftId: string, pid: string, publicRead: boolean) {
    const person = await this.prisma.person.findFirst({
      where: { id: pid, familyTreeId: ftId },
    });
    if (!person) throw new NotFoundException('Không tìm thấy nhân vật');
    return publicRead ? maskLivingPerson(person) : person;
  }

  async update(
    ftId: string,
    pid: string,
    actor: ActorContext,
    ip: string | null,
    dto: UpdatePersonDto,
  ) {
    const before = await this.prisma.person.findFirst({
      where: { id: pid, familyTreeId: ftId },
      include: {
        relationshipsAsChild: {
          where: { type: 'PARENT_CHILD' },
          select: { id: true, parentId: true },
        },
      },
    });
    if (!before) throw new NotFoundException('Không tìm thấy nhân vật');

    // Hạn chế EDITOR chỉ sửa nhân vật do mình tạo nếu OWNER bật cài đặt
    if (
      actor.role === 'EDITOR' &&
      actor.settings.editorScopeOwnBranch === true &&
      before.createdByUserId !== actor.userId &&
      before.createdByUserId !== null
    ) {
      throw new ForbiddenException(
        'Chế độ hạn chế: bạn chỉ được sửa nhân vật do bạn tạo',
      );
    }

    // Xử lý kiểm tra parentIds nếu được gửi lên
    let targetParentIds: string[] | null = null;
    if (dto.parentIds !== undefined) {
      targetParentIds = Array.from(new Set(dto.parentIds)).filter(Boolean);
      if (targetParentIds.length > 2) {
        throw new BadRequestException('Một nhân vật chỉ có thể có tối đa 2 cha mẹ sinh học');
      }
      if (targetParentIds.includes(pid)) {
        throw new BadRequestException('Một nhân vật không thể là cha mẹ của chính mình');
      }
      if (targetParentIds.length > 0) {
        const parents = await this.prisma.person.findMany({
          where: { id: { in: targetParentIds }, familyTreeId: ftId },
          select: { id: true, generation: true, gender: true },
        });
        if (parents.length !== targetParentIds.length) {
          throw new BadRequestException('Một hoặc nhiều cha/mẹ được chọn không thuộc gia phả này');
        }
        for (const pId of targetParentIds) {
          const wouldCycle = await this.relationshipsService.wouldCreateCycle(
            this.prisma,
            ftId,
            pId,
            pid,
          );
          if (wouldCycle) {
            throw new BadRequestException('Không thể chọn cha/mẹ vì sẽ tạo thành vòng lặp phả hệ');
          }
        }
      }
    }

    // Kiểm tra ràng buộc thế hệ (generation)
    let newGen = dto.generation;
    if (newGen !== undefined) {
      const effectiveParentIds =
        targetParentIds !== null
          ? targetParentIds
          : (before.relationshipsAsChild.map((r) => r.parentId).filter(Boolean) as string[]);
      if (effectiveParentIds.length > 0) {
        const parents = await this.prisma.person.findMany({
          where: { id: { in: effectiveParentIds }, familyTreeId: ftId },
          select: { generation: true },
        });
        const maxParentGen = Math.max(...parents.map((p) => p.generation || 1));
        if (newGen <= maxParentGen) {
          throw new BadRequestException(
            `Thế hệ của con (Đời ${newGen}) phải lớn hơn thế hệ của cha/mẹ (Đời ${maxParentGen})`,
          );
        }
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const p = await tx.person.update({
        where: { id: pid },
        data: {
          firstName: dto.firstName !== undefined ? dto.firstName.trim() : undefined,
          lastName: dto.lastName !== undefined ? dto.lastName?.trim() || null : undefined,
          gender: (dto.gender as never) ?? undefined,
          generation: newGen !== undefined ? newGen : undefined,
          birthOrder: dto.birthOrder !== undefined ? dto.birthOrder : undefined,
          birthDate:
            dto.birthDate !== undefined
              ? dto.birthDate
                ? new Date(dto.birthDate)
                : null
              : undefined,
          deathDate:
            dto.deathDate !== undefined
              ? dto.deathDate
                ? new Date(dto.deathDate)
                : null
              : undefined,
          bio: dto.bio !== undefined ? (dto.bio?.trim() ?? null) : undefined,
          avatar: dto.avatar !== undefined ? dto.avatar : undefined,
        },
      });

      // Nếu parentIds được gửi lên, cập nhật chính xác quan hệ cha mẹ (Authoritative Desired Parent Set)
      if (targetParentIds !== null) {
        const existingRels = before.relationshipsAsChild;
        const existingParentIds = new Set(existingRels.map((r) => r.parentId));
        const targetParentSet = new Set(targetParentIds);

        // Xóa các quan hệ cha mẹ cũ bị bỏ
        const toDeleteIds = existingRels
          .filter((r) => r.parentId && !targetParentSet.has(r.parentId))
          .map((r) => r.id);
        if (toDeleteIds.length > 0) {
          await tx.relationship.deleteMany({
            where: { id: { in: toDeleteIds } },
          });
        }

        // Thêm các quan hệ cha mẹ mới
        const toAddParentIds = targetParentIds.filter((id) => !existingParentIds.has(id));
        if (toAddParentIds.length > 0) {
          const parentObjs = await tx.person.findMany({
            where: { id: { in: toAddParentIds } },
            select: { id: true, gender: true },
          });
          for (const pId of toAddParentIds) {
            await tx.relationship.create({
              data: {
                familyTreeId: ftId,
                type: 'PARENT_CHILD',
                childId: pid,
                parentId: pId,
                parentKind: 'BIOLOGICAL',
              },
            });
          }
        }
      }

      // Lan truyền cập nhật thế hệ con cháu toàn cây nếu có đổi cha mẹ hoặc đổi generation
      if (targetParentIds !== null || newGen !== undefined) {
        await this.relationshipsService.recomputeGenerations(tx, ftId);
      }

      return p;
    });

    await this.audit.record({
      actorUserId: actor.userId,
      familyTreeId: ftId,
      action: 'PERSON.UPDATE',
      entityType: 'Person',
      entityId: pid,
      beforeData: {
        firstName: before.firstName,
        lastName: before.lastName,
        generation: before.generation,
        birthDate: before.birthDate,
        deathDate: before.deathDate,
        bio: before.bio,
      },
      afterData: {
        firstName: updated.firstName,
        lastName: updated.lastName,
        generation: updated.generation,
        birthDate: updated.birthDate,
        deathDate: updated.deathDate,
        bio: updated.bio,
      },
      ip,
    });

    return updated;
  }

  async remove(ftId: string, pid: string, actor: ActorContext, ip: string | null) {
    const person = await this.prisma.person.findFirst({
      where: { id: pid, familyTreeId: ftId },
      select: {
        id: true,
        firstName: true,
        _count: {
          select: {
            relationshipsAsChild: true,
            relationshipsAsParent: true,
            relationshipsAsPartnerA: true,
            relationshipsAsPartnerB: true,
            claimedByMemberships: true,
          },
        },
      },
    });
    if (!person) throw new NotFoundException('Không tìm thấy nhân vật');

    const edges =
      person._count.relationshipsAsChild +
      person._count.relationshipsAsParent +
      person._count.relationshipsAsPartnerA +
      person._count.relationshipsAsPartnerB;

    if (edges > 0) {
      throw new BadRequestException(
        'Nhân vật còn liên kết quan hệ trên cây. Hãy xóa/gỡ quan hệ trước khi xóa nhân vật.',
      );
    }
    if (person._count.claimedByMemberships > 0) {
      throw new BadRequestException(
        'Nhân vật đã liên kết với một tài khoản thành viên. Gở liên kết trước khi xóa.',
      );
    }

    await this.prisma.person.delete({ where: { id: pid } });

    await this.audit.record({
      actorUserId: actor.userId,
      familyTreeId: ftId,
      action: 'PERSON.DELETE',
      entityType: 'Person',
      entityId: pid,
      beforeData: { firstName: person.firstName },
      ip,
    });

    return { message: 'Đã xóa nhân vật' };
  }

  /**
   * Lấy danh sách anh chị em (Sibling Context) của một nhân vật.
   * Tuân thủ các nguyên tắc Phase 2:
   * - Không tự suy diễn birthOrder
   * - Không merge tùy tiện khi có nhiều cha mẹ khác nhau
   * - Sắp xếp: có birthOrder tăng dần, null đưa xuống cuối
   * - Báo cờ duplicate nếu có trùng birthOrder
   * - Tenant isolation & mask living person
   */
  async getSiblings(ftId: string, pid: string, publicRead = false) {
    const person = await this.prisma.person.findFirst({
      where: { id: pid, familyTreeId: ftId },
      select: { id: true, familyTreeId: true },
    });
    if (!person) throw new NotFoundException('Không tìm thấy nhân vật');

    // Tìm tất cả cha/mẹ của nhân vật này trong cây
    const parentRels = await this.prisma.relationship.findMany({
      where: {
        familyTreeId: ftId,
        type: 'PARENT_CHILD',
        childId: pid,
      },
      select: { parentId: true },
    });

    const parentIds = Array.from(
      new Set(parentRels.map((r) => r.parentId).filter(Boolean) as string[]),
    );

    // Nếu không có cha mẹ: không xác định được nhóm anh chị em
    if (parentIds.length === 0) {
      return {
        targetPersonId: pid,
        parentIds: [],
        siblings: [],
        hasDuplicateBirthOrder: false,
        message: 'Chưa có thông tin cha mẹ nên chưa xác định được nhóm anh chị em',
      };
    }

    // Nếu có > 2 cha mẹ (đồ thị phức tạp/nhận nuôi chưa rõ): an toàn báo không xác định thay vì đoán
    if (parentIds.length > 2) {
      return {
        targetPersonId: pid,
        parentIds,
        siblings: [],
        hasDuplicateBirthOrder: false,
        message: 'Không xác định được nhóm anh chị em',
      };
    }

    // Tìm tất cả các quan hệ PARENT_CHILD liên quan đến các cha mẹ này
    const allChildRels = await this.prisma.relationship.findMany({
      where: {
        familyTreeId: ftId,
        type: 'PARENT_CHILD',
        parentId: { in: parentIds },
      },
      select: { parentId: true, childId: true },
    });

    // Gom tập cha mẹ của từng đứa con
    const childParentMap = new Map<string, Set<string>>();
    for (const rel of allChildRels) {
      if (!rel.childId || !rel.parentId) continue;
      if (!childParentMap.has(rel.childId)) {
        childParentMap.set(rel.childId, new Set<string>());
      }
      childParentMap.get(rel.childId)!.add(rel.parentId);
    }

    // Lấy danh sách tất cả các cha mẹ của các đứa con này trong DB để kiểm tra xem có cha mẹ ngoại lai (ngoài parentIds) không
    const allParentRelsOfChildren = await this.prisma.relationship.findMany({
      where: {
        familyTreeId: ftId,
        type: 'PARENT_CHILD',
        childId: { in: Array.from(childParentMap.keys()) },
      },
      select: { parentId: true, childId: true },
    });

    const fullChildParentMap = new Map<string, Set<string>>();
    for (const rel of allParentRelsOfChildren) {
      if (!rel.childId || !rel.parentId) continue;
      if (!fullChildParentMap.has(rel.childId)) {
        fullChildParentMap.set(rel.childId, new Set<string>());
      }
      fullChildParentMap.get(rel.childId)!.add(rel.parentId);
    }

    const targetParentSet = new Set(parentIds);
    const validSiblingChildIds: string[] = [];

    for (const [cId, cParents] of fullChildParentMap.entries()) {
      // Nếu đứa con này có cha mẹ nằm ngoài tập parentIds của target person -> thuộc sibling group khác, không tự ý merge!
      let hasForeignParent = false;
      for (const p of cParents) {
        if (!targetParentSet.has(p)) {
          hasForeignParent = true;
          break;
        }
      }
      if (hasForeignParent) continue;

      validSiblingChildIds.push(cId);
    }

    // Query chi tiết thông tin các anh chị em hợp lệ
    const siblingPersons = await this.prisma.person.findMany({
      where: {
        id: { in: validSiblingChildIds },
        familyTreeId: ftId,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        gender: true,
        birthDate: true,
        deathDate: true,
        avatar: true,
        bio: true,
        generation: true,
        birthOrder: true,
        accountStatus: true,
      },
    });

    // Format và sắp xếp:
    // 1. birthOrder != null tăng dần (1, 2, 3...)
    // 2. birthOrder == null đưa xuống cuối
    // 3. Nếu trùng birthOrder, dùng birthDate hoặc id làm tie-breaker, TUYỆT ĐỐI không đổi birthOrder
    const sorted = [...siblingPersons].sort((a, b) => {
      if (a.birthOrder != null && b.birthOrder != null) {
        if (a.birthOrder !== b.birthOrder) {
          return a.birthOrder - b.birthOrder;
        }
        if (a.birthDate && b.birthDate) {
          return new Date(a.birthDate).getTime() - new Date(b.birthDate).getTime();
        }
        return a.id.localeCompare(b.id);
      }
      if (a.birthOrder != null && b.birthOrder == null) return -1;
      if (a.birthOrder == null && b.birthOrder != null) return 1;

      if (a.birthDate && b.birthDate) {
        return new Date(a.birthDate).getTime() - new Date(b.birthDate).getTime();
      }
      return a.id.localeCompare(b.id);
    });

    // Kiểm tra duplicate birthOrder
    const orderCounts = new Map<number, number>();
    for (const s of sorted) {
      if (s.birthOrder != null) {
        orderCounts.set(s.birthOrder, (orderCounts.get(s.birthOrder) || 0) + 1);
      }
    }
    const hasDuplicateBirthOrder = Array.from(orderCounts.values()).some((c) => c > 1);

    const tree = await this.prisma.familyTree.findFirst({
      where: { id: ftId, deletedAt: null },
      select: { settings: true },
    });
    const hideLiving = publicRead && ((tree?.settings as any)?.hideLivingDetails ?? true);

    const formattedSiblings = sorted.map((p) => {
      const item = {
        ...p,
        isCurrent: p.id === pid,
      };
      return hideLiving ? maskLivingPerson(item) : item;
    });

    return {
      targetPersonId: pid,
      parentIds,
      siblings: formattedSiblings,
      hasDuplicateBirthOrder,
      message: hasDuplicateBirthOrder ? 'Có nhiều người đang cùng thứ tự sinh.' : undefined,
    };
  }
}
