import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../common/audit/audit.service';
import { CreateFamilyTreeDto } from './dto/create-family-tree.dto';
import { UpdateFamilyTreeDto } from './dto/update-family-tree.dto';
import { Privacy } from '@prisma/client';

/** Bỏ dấu tiếng Việt để tạo slug */
function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

@Injectable()
export class FamilyTreesService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  async create(userId: string, ip: string | null, dto: CreateFamilyTreeDto) {
    // Tạo slug duy nhất
    let slug = slugify(dto.name || 'gia-pha');
    if (!slug) slug = 'gia-pha';
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = attempt === 0 ? slug : `${slug}-${Math.random().toString(36).slice(2, 6)}`;
      const taken = await this.prisma.familyTree.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });
      if (!taken) {
        slug = candidate;
        break;
      }
      if (attempt === 4) throw new ConflictException('Không tạo được slug duy nhất, thử lại');
    }

    const tree = await this.prisma.$transaction(async (tx) => {
      const created = await tx.familyTree.create({
        data: {
          name: dto.name.trim(),
          surname: dto.surname?.trim() || null,
          description: dto.description?.trim() || null,
          coverImage: dto.coverImage ?? null,
          privacy: dto.privacy ?? Privacy.PRIVATE,
          settings: {
            hideLivingDetails: true,
            editorScopeOwnBranch: false,
          },
          creatorId: userId,
          slug,
        },
      });
      await tx.familyTreeMember.create({
        data: {
          familyTreeId: created.id,
          userId,
          role: 'OWNER',
          status: 'ACTIVE',
        },
      });
      // Mốc khởi lập — giữ tinh thần "cột mốc lịch sử" của bản cũ
      await tx.milestone.create({
        data: {
          familyTreeId: created.id,
          date: new Date(),
          event: `Gia phả "${created.name}" được số hóa — khởi đầu kết nối cội nguồn`,
          icon: 'Star',
          createdByUserId: userId,
        },
      });
      return created;
    });

    await this.audit.record({
      actorUserId: userId,
      familyTreeId: tree.id,
      action: 'FAMILY_TREE.CREATE',
      entityType: 'FamilyTree',
      entityId: tree.id,
      afterData: { name: tree.name, privacy: tree.privacy },
      ip,
    });

    return tree;
  }

  async listMine(userId: string) {
    return this.prisma.familyTree.findMany({
      where: { deletedAt: null, members: { some: { userId, status: 'ACTIVE' } } },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        slug: true,
        surname: true,
        description: true,
        coverImage: true,
        privacy: true,
        createdAt: true,
        members: {
          where: { userId, status: 'ACTIVE' },
          select: { role: true, personId: true },
        },
        _count: { select: { persons: true, members: true } },
      },
    });
  }

  async discover() {
    return this.prisma.familyTree.findMany({
      where: { deletedAt: null, privacy: 'PUBLIC' },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        name: true,
        slug: true,
        surname: true,
        description: true,
        coverImage: true,
        createdAt: true,
        _count: { select: { persons: true, members: true } },
      },
    });
  }

  async getById(ftId: string) {
    const tree = await this.prisma.familyTree.findFirst({
      where: { id: ftId, deletedAt: null },
      select: {
        id: true,
        name: true,
        slug: true,
        surname: true,
        description: true,
        coverImage: true,
        privacy: true,
        settings: true,
        creatorId: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { persons: true, members: true } },
      },
    });
    if (!tree) throw new NotFoundException('Gia phả không tồn tại');
    return tree;
  }

  async update(
    ftId: string,
    actorId: string | null,
    ip: string | null,
    dto: UpdateFamilyTreeDto,
  ) {
    const before = await this.prisma.familyTree.findFirst({
      where: { id: ftId, deletedAt: null },
    });
    if (!before) throw new NotFoundException('Gia phả không tồn tại');

    const updated = await this.prisma.familyTree.update({
      where: { id: ftId },
      data: {
        name: dto.name?.trim(),
        surname: dto.surname !== undefined ? dto.surname?.trim() || null : undefined,
        description: dto.description !== undefined ? dto.description?.trim() || null : undefined,
        coverImage: dto.coverImage !== undefined ? dto.coverImage : undefined,
        privacy: dto.privacy,
      },
    });

    await this.audit.record({
      actorUserId: actorId,
      familyTreeId: ftId,
      action: 'FAMILY_TREE.UPDATE',
      entityType: 'FamilyTree',
      entityId: ftId,
      beforeData: {
        name: before.name,
        surname: before.surname,
        description: before.description,
        privacy: before.privacy,
      },
      afterData: {
        name: updated.name,
        surname: updated.surname,
        description: updated.description,
        privacy: updated.privacy,
      },
      ip,
    });

    return updated;
  }

  async updateSettings(
    ftId: string,
    actorId: string | null,
    ip: string | null,
    patch: Record<string, unknown>,
  ) {
    const tree = await this.prisma.familyTree.findFirst({
      where: { id: ftId, deletedAt: null },
      select: { id: true, settings: true },
    });
    if (!tree) throw new NotFoundException('Gia phả không tồn tại');

    const current = (tree.settings as Record<string, unknown>) ?? {};
    const ALLOWED = ['hideLivingDetails', 'editorScopeOwnBranch'];
    const next: Record<string, unknown> = { ...current };
    for (const key of Object.keys(patch)) {
      if (!ALLOWED.includes(key)) continue;
      next[key] = Boolean(patch[key]);
    }

    const updated = await this.prisma.familyTree.update({
      where: { id: ftId },
      data: { settings: next as never },
      select: { id: true, settings: true },
    });

    await this.audit.record({
      actorUserId: actorId,
      familyTreeId: ftId,
      action: 'FAMILY_TREE.UPDATE_SETTINGS',
      entityType: 'FamilyTree',
      entityId: ftId,
      beforeData: current as never,
      afterData: next as never,
      ip,
    });

    return updated;
  }

  /** Soft-delete cây gia phả */
  async softDelete(ftId: string, actorId: string, ip: string | null) {
    const tree = await this.prisma.familyTree.findFirst({
      where: { id: ftId, deletedAt: null },
      select: { id: true, name: true },
    });
    if (!tree) throw new NotFoundException('Gia phả không tồn tại');

    await this.prisma.familyTree.update({
      where: { id: ftId },
      data: { deletedAt: new Date() },
    });

    await this.audit.record({
      actorUserId: actorId,
      familyTreeId: ftId,
      action: 'FAMILY_TREE.DELETE',
      entityType: 'FamilyTree',
      entityId: ftId,
      afterData: { name: tree.name },
      ip,
    });

    return { message: 'Đã xóa gia phả' };
  }

  /** Chuyển quyền OWNER: chỉ OWNER hiện tại được gọi (đã chặn ở guard) */
  async transferOwnership(
    ftId: string,
    currentOwnerId: string,
    ip: string | null,
    newOwnerUserId: string,
  ) {
    if (currentOwnerId === newOwnerUserId) {
      throw new BadRequestException('Bạn đã là chủ của gia phả này');
    }

    const target = await this.prisma.familyTreeMember.findUnique({
      where: {
        familyTreeId_userId: { familyTreeId: ftId, userId: newOwnerUserId },
      },
    });
    if (!target || target.status !== 'ACTIVE') {
      throw new BadRequestException('Người nhận quyền phải là thành viên đang hoạt động của gia phả');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      // Bất biến: đúng 1 OWNER/cây — hạ người cũ trước khi nâng người mới
      await tx.familyTreeMember.updateMany({
        where: { familyTreeId: ftId, role: 'OWNER' },
        data: { role: 'ADMIN' },
      });
      return tx.familyTreeMember.update({
        where: { id: target.id },
        data: { role: 'OWNER' },
      });
    });

    await this.audit.record({
      actorUserId: currentOwnerId,
      familyTreeId: ftId,
      action: 'FAMILY_TREE.TRANSFER_OWNERSHIP',
      entityType: 'FamilyTreeMember',
      entityId: result.id,
      beforeData: { role: target.role, userId: newOwnerUserId },
      afterData: { role: 'OWNER', userId: newOwnerUserId },
      ip,
    });

    return {
      message: 'Đã chuyển quyền sở hữu thành công',
      previousOwnerRole: 'ADMIN' as const,
      newOwner: newOwnerUserId,
    };
  }
}
