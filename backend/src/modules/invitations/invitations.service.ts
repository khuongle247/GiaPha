import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  GoneException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { randomUUID, randomBytes } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../common/audit/audit.service';
import { CreateInvitationDto } from './dto/invitation.dto';

@Injectable()
export class InvitationsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  async create(
    ftId: string,
    inviterUserId: string,
    ip: string | null,
    dto: CreateInvitationDto,
  ) {
    if (!dto.targetEmail && !dto.personId) {
      throw new BadRequestException('Cần chọn một nhân vật trên cây hoặc nhập email để mời');
    }

    let person = null;
    if (dto.personId) {
      person = await this.prisma.person.findFirst({
        where: { id: dto.personId, familyTreeId: ftId },
      });
      if (!person) {
        throw new NotFoundException('Nhân vật không thuộc gia phả này');
      }
      if (person.accountStatus === 'CLAIMED') {
        throw new ConflictException(
          'Nhân vật này đã được liên kết với một tài khoản khác',
        );
      }
      const pendingSamePerson = await this.prisma.invitation.findFirst({
        where: { familyTreeId: ftId, personId: dto.personId, status: 'PENDING' },
        select: { id: true },
      });
      if (pendingSamePerson) {
        throw new ConflictException('Đã có lời mời đang chờ cho nhân vật này');
      }
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + (dto.expiresInDays ?? 7));

    const created = await this.prisma.$transaction(async (tx) => {
      const invitation = await tx.invitation.create({
        data: {
          familyTreeId: ftId,
          inviterUserId,
          targetEmail: dto.targetEmail?.toLowerCase().trim() ?? null,
          token: randomUUID(),
          role: dto.role as never,
          personId: dto.personId ?? null,
          status: 'PENDING',
          expiresAt,
        },
      });
      if (person && person.accountStatus !== 'INVITED') {
        await tx.person.update({
          where: { id: person.id },
          data: { accountStatus: 'INVITED' },
        });
      }
      return invitation;
    });

    await this.audit.record({
      actorUserId: inviterUserId,
      familyTreeId: ftId,
      action: 'INVITATION.CREATE',
      entityType: 'Invitation',
      entityId: created.id,
      afterData: {
        role: dto.role,
        personId: dto.personId ?? null,
        targetEmail: dto.targetEmail ?? null,
      },
      ip,
    });

    return created;
  }

  async listAll(ftId: string) {
    return this.prisma.invitation.findMany({
      where: { familyTreeId: ftId },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        token: true,
        role: true,
        status: true,
        targetEmail: true,
        expiresAt: true,
        respondedAt: true,
        createdAt: true,
        inviterUserId: true,
        person: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  async cancel(ftId: string, invitationId: string, actorId: string, ip: string | null) {
    const invitation = await this.prisma.invitation.findFirst({
      where: { id: invitationId, familyTreeId: ftId },
    });
    if (!invitation) throw new NotFoundException('Lời mời không tồn tại');
    if (invitation.status !== 'PENDING') {
      throw new ConflictException(`Lời mời đang ở trạng thái ${invitation.status}`);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.invitation.update({
        where: { id: invitationId },
        data: { status: 'CANCELLED', respondedAt: new Date() },
      });
      if (invitation.personId) {
        const otherPending = await tx.invitation.count({
          where: { familyTreeId: ftId, personId: invitation.personId, status: 'PENDING' },
        });
        if (otherPending === 0) {
          await tx.person.updateMany({
            where: { id: invitation.personId, accountStatus: 'INVITED' },
            data: { accountStatus: 'UNCLAIMED' },
          });
        }
      }
    });

    await this.audit.record({
      actorUserId: actorId,
      familyTreeId: ftId,
      action: 'INVITATION.CANCEL',
      entityType: 'Invitation',
      entityId: invitationId,
      ip,
    });

    return { message: 'Đã thu hồi lời mời' };
  }

  /** Xem trước lời mời — công khai qua token */
  async preview(token: string) {
    const invitation = await this.resolveValid(token);

    const [tree, inviter, person] = await Promise.all([
      this.prisma.familyTree.findUnique({
        where: { id: invitation.familyTreeId },
        select: { name: true, slug: true, surname: true },
      }),
      this.prisma.user.findUnique({
        where: { id: invitation.inviterUserId },
        select: { fullName: true, email: true },
      }),
      invitation.personId
        ? this.prisma.person.findUnique({
            where: { id: invitation.personId },
            select: {
              firstName: true,
              lastName: true,
              gender: true,
              generation: true,
              deathDate: true,
            },
          })
        : Promise.resolve(null),
    ]);

    return {
      familyTree: tree,
      inviter,
      role: invitation.role,
      status: invitation.status,
      expiresAt: invitation.expiresAt,
      person,
    };
  }

  async accept(token: string, userId: string, ip: string | null) {
    const invitation = await this.resolveValid(token);

    const currentUser = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true },
    });
    if (!currentUser) {
      throw new UnauthorizedException('Người dùng không tồn tại');
    }

    if (invitation.targetEmail) {
      if (currentUser.email.trim().toLowerCase() !== invitation.targetEmail.trim().toLowerCase()) {
        throw new ForbiddenException('Lời mời này được gửi cho địa chỉ email khác');
      }
    }

    const membership = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.familyTreeMember.findUnique({
        where: {
          familyTreeId_userId: {
            familyTreeId: invitation.familyTreeId,
            userId,
          },
        },
      });

      let memberRow;
      if (existing && existing.status === 'ACTIVE' && !existing.personId && invitation.personId) {
        // Đã là thành viên nhưng chưa claim → gắn node nhân vật
        memberRow = await tx.familyTreeMember.update({
          where: { id: existing.id },
          data: { personId: invitation.personId },
        });
      } else if (existing && existing.status === 'ACTIVE') {
        throw new ConflictException('Bạn đã là thành viên của gia phả này');
      } else {
        memberRow = await tx.familyTreeMember.create({
          data: {
            familyTreeId: invitation.familyTreeId,
            userId,
            role: invitation.role as never,
            personId: invitation.personId,
          },
        });
      }

      if (invitation.personId) {
        try {
          await tx.person.update({
            where: { id: invitation.personId },
            data: { accountStatus: 'CLAIMED' },
          });
        } catch (e) {
          if (this.isP2002(e)) {
            throw new ConflictException(
              'Nhân vật đã được xác thực bởi tài khoản khác',
            );
          }
          throw e;
        }
      }

      await tx.invitation.update({
        where: { id: invitation.id },
        data: { status: 'ACCEPTED', respondedAt: new Date() },
      });

      return memberRow;
    });

    await this.audit.record({
      actorUserId: userId,
      familyTreeId: invitation.familyTreeId,
      action: 'INVITATION.ACCEPT',
      entityType: 'FamilyTreeMember',
      entityId: membership.id,
      afterData: { role: invitation.role, personId: invitation.personId },
      ip,
    });

    return {
      message: 'Chào mừng bạn đã tham gia gia phả!',
      membershipId: membership.id,
    };
  }

  async reject(token: string, maybeUserId: string | null, ip: string | null) {
    const invitation = await this.resolveValid(token);

    await this.prisma.$transaction(async (tx) => {
      await tx.invitation.update({
        where: { id: invitation.id },
        data: { status: 'REJECTED', respondedAt: new Date() },
      });
      if (invitation.personId) {
        const otherPending = await tx.invitation.count({
          where: {
            familyTreeId: invitation.familyTreeId,
            personId: invitation.personId,
            status: 'PENDING',
          },
        });
        if (otherPending === 0) {
          await tx.person.updateMany({
            where: { id: invitation.personId, accountStatus: 'INVITED' },
            data: { accountStatus: 'UNCLAIMED' },
          });
        }
      }
    });

    await this.audit.record({
      actorUserId: maybeUserId,
      familyTreeId: invitation.familyTreeId,
      action: 'INVITATION.REJECT',
      entityType: 'Invitation',
      entityId: invitation.id,
      ip,
    });

    return { message: 'Đã từ chối lời mời' };
  }

  private async resolveValid(token: string) {
    const invitation = await this.prisma.invitation.findUnique({ where: { token } });
    if (!invitation) throw new NotFoundException('Lời mời không tồn tại');
    if (
      invitation.status === 'PENDING' &&
      invitation.expiresAt &&
      invitation.expiresAt < new Date()
    ) {
      await this.prisma.invitation.update({
        where: { id: invitation.id },
        data: { status: 'EXPIRED' },
      });
      invitation.status = 'EXPIRED';
    }
    if (invitation.status === 'EXPIRED') {
      throw new GoneException('Lời mời đã hết hạn');
    }
    if (invitation.status !== 'PENDING') {
      throw new ConflictException(`Lời mời đã được xử lý (${invitation.status})`);
    }
    return invitation;
  }

  private isP2002(e: unknown): boolean {
    return (
      typeof e === 'object' &&
      e !== null &&
      (e as { code?: string }).code === 'P2002'
    );
  }

  /** Lấy hoặc tự động khởi tạo link mời nhóm cho gia phả */
  async getGroupInvite(ftId: string) {
    const tree = await this.prisma.familyTree.findFirst({
      where: { id: ftId, deletedAt: null },
      select: { id: true, name: true, settings: true },
    });
    if (!tree) throw new NotFoundException('Gia phả không tồn tại');

    const settings = (tree.settings as any) || {};
    let groupInvite = settings.groupInvite;

    if (!groupInvite || !groupInvite.code) {
      const code = randomBytes(16).toString('hex');
      groupInvite = {
        code,
        enabled: true,
        role: 'VIEWER',
        createdAt: new Date().toISOString(),
      };
      await this.prisma.familyTree.update({
        where: { id: ftId },
        data: {
          settings: {
            ...settings,
            groupInvite,
          },
        },
      });
    }

    return {
      code: groupInvite.code,
      enabled: groupInvite.enabled ?? true,
      role: groupInvite.role ?? 'VIEWER',
    };
  }

  /** Đổi mã liên kết nhóm mới (mã cũ lập tức bị vô hiệu hóa) */
  async regenerateGroupInvite(ftId: string, actorUserId: string, ip: string | null) {
    const tree = await this.prisma.familyTree.findFirst({
      where: { id: ftId, deletedAt: null },
      select: { id: true, settings: true },
    });
    if (!tree) throw new NotFoundException('Gia phả không tồn tại');

    const settings = (tree.settings as any) || {};
    const newCode = randomBytes(16).toString('hex');
    const groupInvite = {
      ...(settings.groupInvite || {}),
      code: newCode,
      enabled: true,
      role: 'VIEWER',
      updatedAt: new Date().toISOString(),
    };

    await this.prisma.familyTree.update({
      where: { id: ftId },
      data: {
        settings: {
          ...settings,
          groupInvite,
        },
      },
    });

    await this.audit.record({
      actorUserId,
      familyTreeId: ftId,
      action: 'GROUP_INVITE.REGENERATE',
      entityType: 'FamilyTree',
      entityId: ftId,
      ip,
    });

    return {
      code: newCode,
      enabled: groupInvite.enabled,
      role: groupInvite.role,
      message: 'Đã đổi mã liên kết nhóm mới',
    };
  }

  /** Bật / Tắt tính năng tham gia bằng link nhóm */
  async toggleGroupInvite(ftId: string, enabled: boolean, actorUserId: string, ip: string | null) {
    const tree = await this.prisma.familyTree.findFirst({
      where: { id: ftId, deletedAt: null },
      select: { id: true, settings: true },
    });
    if (!tree) throw new NotFoundException('Gia phả không tồn tại');

    const settings = (tree.settings as any) || {};
    const currentInvite = settings.groupInvite || {
      code: randomBytes(16).toString('hex'),
      role: 'VIEWER',
    };

    const groupInvite = {
      ...currentInvite,
      enabled: Boolean(enabled),
      updatedAt: new Date().toISOString(),
    };

    await this.prisma.familyTree.update({
      where: { id: ftId },
      data: {
        settings: {
          ...settings,
          groupInvite,
        },
      },
    });

    await this.audit.record({
      actorUserId,
      familyTreeId: ftId,
      action: 'GROUP_INVITE.TOGGLE',
      entityType: 'FamilyTree',
      entityId: ftId,
      afterData: { enabled: groupInvite.enabled },
      ip,
    });

    return {
      code: groupInvite.code,
      enabled: groupInvite.enabled,
      message: groupInvite.enabled ? 'Đã bật link tham gia nhóm' : 'Đã khóa link tham gia nhóm',
    };
  }

  /** Xem trước thông tin link nhóm (Public Preview) */
  async previewGroupInvite(code: string) {
    if (!code || typeof code !== 'string') {
      throw new NotFoundException('Mã mời nhóm không hợp lệ');
    }

    const trees = await this.prisma.familyTree.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        coverImage: true,
        settings: true,
        creator: {
          select: { id: true, fullName: true },
        },
        _count: {
          select: {
            members: { where: { status: 'ACTIVE' } },
          },
        },
      },
    });

    const tree = trees.find((t) => (t.settings as any)?.groupInvite?.code === code);
    if (!tree) {
      throw new NotFoundException('Liên kết mời nhóm không tồn tại hoặc đã được thay đổi');
    }

    const groupInvite = (tree.settings as any)?.groupInvite;
    if (!groupInvite || groupInvite.enabled === false) {
      throw new BadRequestException('Liên kết tham gia nhóm này hiện đang bị tạm khóa bởi người quản trị');
    }

    // Query bounded persons whitelist for claim preview
    const persons = await this.prisma.person.findMany({
      where: { familyTreeId: tree.id },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        gender: true,
        generation: true,
        birthOrder: true,
        birthDate: true,
        deathDate: true,
        accountStatus: true,
      },
      orderBy: [
        { generation: 'asc' },
        { birthOrder: 'asc' },
        { firstName: 'asc' },
      ],
      take: 200,
    });

    const claimedMembers = await this.prisma.familyTreeMember.findMany({
      where: {
        familyTreeId: tree.id,
        personId: { not: null },
        status: 'ACTIVE',
      },
      select: { personId: true },
    });
    const claimedPersonIds = new Set(
      claimedMembers.map((m) => m.personId).filter(Boolean) as string[],
    );

    const claimablePersons = persons.map((p) => {
      const isClaimed = p.accountStatus === 'CLAIMED' || claimedPersonIds.has(p.id);
      const claimable = p.accountStatus === 'UNCLAIMED' && !claimedPersonIds.has(p.id);
      let birthYear: number | null = null;
      if (p.birthDate) {
        birthYear = new Date(p.birthDate).getFullYear();
      }
      const displayName = `${p.lastName ? p.lastName + ' ' : ''}${p.firstName}`.trim();

      return {
        id: p.id,
        displayName,
        gender: p.gender,
        generation: p.generation,
        birthOrder: p.birthOrder,
        birthYear,
        claimable,
        isClaimed,
      };
    });

    return {
      valid: true,
      type: 'GROUP_INVITE',
      code,
      familyTree: {
        id: tree.id,
        name: tree.name,
        slug: tree.slug,
        description: tree.description,
        coverImage: tree.coverImage,
      },
      owner: tree.creator ? { id: tree.creator.id, fullName: tree.creator.fullName } : null,
      memberCount: tree._count.members,
      role: groupInvite.role || 'VIEWER',
      defaultRole: groupInvite.role || 'VIEWER',
      claimablePersons,
    };
  }

  /** Chấp nhận tham gia bằng link nhóm */
  async acceptGroupInvite(code: string, userId: string, ip: string | null) {
    if (!code || typeof code !== 'string') {
      throw new NotFoundException('Mã mời nhóm không hợp lệ');
    }

    const trees = await this.prisma.familyTree.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        settings: true,
      },
    });

    const tree = trees.find((t) => (t.settings as any)?.groupInvite?.code === code);
    if (!tree) {
      throw new NotFoundException('Liên kết mời nhóm không tồn tại hoặc đã được thay đổi');
    }

    const groupInvite = (tree.settings as any)?.groupInvite;
    if (!groupInvite || groupInvite.enabled === false) {
      throw new BadRequestException('Liên kết tham gia nhóm này hiện đang bị tạm khóa');
    }

    const ftId = tree.id;

    // Kiểm tra nếu đã là thành viên (Idempotent)
    const existingMember = await this.prisma.familyTreeMember.findUnique({
      where: { familyTreeId_userId: { familyTreeId: ftId, userId } },
    });

    if (existingMember) {
      if (existingMember.status === 'ACTIVE') {
        return {
          success: true,
          alreadyMember: true,
          familyTreeId: ftId,
          role: existingMember.role,
          message: 'Bạn đã là thành viên của gia phả này',
        };
      } else {
        await this.prisma.familyTreeMember.update({
          where: { id: existingMember.id },
          data: { status: 'ACTIVE', role: (groupInvite.role as never) || 'VIEWER' },
        });
        await this.audit.record({
          actorUserId: userId,
          familyTreeId: ftId,
          action: 'MEMBER.REJOIN_GROUP_LINK',
          entityType: 'FamilyTreeMember',
          entityId: existingMember.id,
          ip,
        });
        return {
          success: true,
          alreadyMember: false,
          familyTreeId: ftId,
          role: (groupInvite.role as never) || 'VIEWER',
          message: 'Chào mừng bạn quay trở lại gia phả!',
        };
      }
    }

    const newMember = await this.prisma.familyTreeMember.create({
      data: {
        familyTreeId: ftId,
        userId,
        role: (groupInvite.role as never) || 'VIEWER',
        status: 'ACTIVE',
        personId: null,
      },
    });

    await this.audit.record({
      actorUserId: userId,
      familyTreeId: ftId,
      action: 'MEMBER.JOIN_GROUP_LINK',
      entityType: 'FamilyTreeMember',
      entityId: newMember.id,
      ip,
    });

    return {
      success: true,
      alreadyMember: false,
      familyTreeId: ftId,
      role: newMember.role,
      message: 'Chào mừng bạn đã tham gia gia phả!',
    };
  }
}
