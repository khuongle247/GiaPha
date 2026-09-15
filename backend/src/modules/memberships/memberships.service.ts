import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../common/audit/audit.service';
import { FtRole } from '@prisma/client';

@Injectable()
export class MembershipsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  async list(ftId: string) {
    return this.prisma.familyTreeMember.findMany({
      where: { familyTreeId: ftId },
      orderBy: [{ role: 'asc' as never }, { joinedAt: 'asc' }],
      select: {
        id: true,
        userId: true,
        personId: true,
        role: true,
        status: true,
        joinedAt: true,
        user: { select: { id: true, email: true, fullName: true, avatar: true } },
        person: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            generation: true,
            avatar: true,
            bio: true,
            gender: true,
            birthDate: true,
            deathDate: true,
            relationshipsAsChild: {
              where: { type: 'PARENT_CHILD' },
              select: {
                parentKind: true,
                parent: {
                  select: { id: true, firstName: true, lastName: true },
                },
              },
            },
            relationshipsAsPartnerA: {
              where: { type: 'SPOUSE' },
              select: {
                partnerB: {
                  select: { id: true, firstName: true, lastName: true },
                },
              },
            },
            relationshipsAsPartnerB: {
              where: { type: 'SPOUSE' },
              select: {
                partnerA: {
                  select: { id: true, firstName: true, lastName: true },
                },
              },
            },
          },
        },
      },
    });
  }

  async changeRole(
    ftId: string,
    memberId: string,
    actorId: string,
    ip: string | null,
    newRole: FtRole,
  ) {
    const member = await this.prisma.familyTreeMember.findFirst({
      where: { id: memberId, familyTreeId: ftId },
      include: { user: { select: { email: true } } },
    });
    if (!member || member.status !== 'ACTIVE') {
      throw new NotFoundException('Thành viên không tồn tại');
    }
    if (newRole === 'OWNER') {
      throw new BadRequestException(
        'Không thể gán trực tiếp vai trò OWNER. Dùng API chuyển quyền sở hữu gia phả.',
      );
    }
    if (member.role === 'OWNER') {
      throw new ForbiddenException(
        'Không thể thay đổi vai trò của OWNER. Dùng chức năng chuyển quyền sở hữu.',
      );
    }
    if (member.userId === actorId) {
      throw new ForbiddenException('Bạn không thể tự thay đổi vai trò của chính mình');
    }

    const before = member.role;
    const updated = await this.prisma.familyTreeMember.update({
      where: { id: memberId },
      data: { role: newRole },
    });

    await this.audit.record({
      actorUserId: actorId,
      familyTreeId: ftId,
      action: 'MEMBER_ROLE.CHANGE',
      entityType: 'FamilyTreeMember',
      entityId: memberId,
      beforeData: { role: before, email: member.user.email },
      afterData: { role: newRole },
      ip,
    });

    return updated;
  }

  async removeMember(
    ftId: string,
    memberId: string,
    actorId: string,
    ip: string | null,
  ) {
    const member = await this.prisma.familyTreeMember.findFirst({
      where: { id: memberId, familyTreeId: ftId },
      include: { user: { select: { email: true } } },
    });
    if (!member) throw new NotFoundException('Thành viên không tồn tại');
    if (member.role === 'OWNER') {
      throw new ForbiddenException('Không thể xóa chủ gia phả. Hãy chuyển quyền trước.');
    }
    if (member.userId === actorId) {
      throw new BadRequestException('Không thể tự xóa chính mình khỏi gia phả bằng chức năng này.');
    }

    await this.prisma.$transaction(async (tx) => {
      // Gở liên kết nhân vật đã claim (nếu có) để người khác có thể mời lại đúng node
      await tx.person.updateMany({
        where: { id: member.personId ?? '__none__' },
        data: { accountStatus: 'UNCLAIMED' },
      });
      await tx.familyTreeMember.delete({ where: { id: memberId } });
    });

    await this.audit.record({
      actorUserId: actorId,
      familyTreeId: ftId,
      action: 'MEMBER.KICK',
      entityType: 'FamilyTreeMember',
      entityId: memberId,
      beforeData: { role: member.role, email: member.user.email },
      ip,
    });

    return { message: 'Đã xóa thành viên khỏi gia phả' };
  }

  /** OWNER tự rời phải chuyển quyền trước */
  async assertCanLeave(ftId: string, userId: string) {
    const me = await this.prisma.familyTreeMember.findUnique({
      where: { familyTreeId_userId: { familyTreeId: ftId, userId } },
    });
    if (me?.role === 'OWNER') {
      throw new BadRequestException(
        'Chủ gia phả cần chuyển quyền sở hữu cho người khác trước khi rời đi',
      );
    }
  }

  /** Tự gán nhân vật trên cây cho chính tài khoản đang đăng nhập */
  async claimPerson(
    ftId: string,
    actorId: string,
    ip: string | null,
    personId: string,
  ) {
    const member = await this.prisma.familyTreeMember.findUnique({
      where: { familyTreeId_userId: { familyTreeId: ftId, userId: actorId } },
    });
    if (!member || member.status !== 'ACTIVE') {
      throw new ForbiddenException('Bạn không phải thành viên hoạt động của gia phả này');
    }
    if (member.personId) {
      throw new ConflictException('Tài khoản của bạn đã được liên kết với một nhân vật trong gia phả');
    }

    const targetPerson = await this.prisma.person.findFirst({
      where: { id: personId, familyTreeId: ftId },
    });
    if (!targetPerson) {
      throw new NotFoundException('Nhân vật không tồn tại trong gia phả này');
    }
    if (targetPerson.accountStatus === 'CLAIMED') {
      throw new ConflictException('Nhân vật này đã được liên kết với một tài khoản khác');
    }

    const existingClaim = await this.prisma.familyTreeMember.findFirst({
      where: { familyTreeId: ftId, personId },
    });
    if (existingClaim) {
      throw new ConflictException('Nhân vật này đã được liên kết với một tài khoản khác');
    }

    const updatedMember = await this.prisma.$transaction(async (tx) => {
      await tx.person.update({
        where: { id: personId },
        data: { accountStatus: 'CLAIMED' },
      });
      return tx.familyTreeMember.update({
        where: { id: member.id },
        data: { personId },
        include: {
          person: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              generation: true,
              gender: true,
              avatar: true,
            },
          },
        },
      });
    });

    await this.audit.record({
      actorUserId: actorId,
      familyTreeId: ftId,
      action: 'MEMBER_PERSON.CLAIM',
      entityType: 'FamilyTreeMember',
      entityId: member.id,
      afterData: {
        personId,
        personName: `${targetPerson.lastName ?? ''} ${targetPerson.firstName}`.trim(),
      },
      ip,
    });

    return updatedMember;
  }

  /** Chủ gia phả (OWNER) gán hoặc hủy liên kết nhân vật cho bất kỳ thành viên nào */
  async linkPerson(
    ftId: string,
    memberId: string,
    actorId: string,
    ip: string | null,
    targetPersonId: string | null,
  ) {
    const member = await this.prisma.familyTreeMember.findFirst({
      where: { id: memberId, familyTreeId: ftId },
      include: { person: true, user: { select: { email: true, fullName: true } } },
    });
    if (!member) {
      throw new NotFoundException('Thành viên không tồn tại trong gia phả');
    }

    const actorMember = await this.prisma.familyTreeMember.findUnique({
      where: { familyTreeId_userId: { familyTreeId: ftId, userId: actorId } },
    });
    if (!actorMember || (actorMember.role !== 'OWNER' && actorMember.role !== 'ADMIN')) {
      throw new ForbiddenException('Chỉ Quản trị viên hoặc Chủ gia phả mới có quyền gán nhân vật');
    }
    if (member.role === 'OWNER' && actorMember.role !== 'OWNER') {
      throw new ForbiddenException('Chỉ Chủ gia phả mới có quyền thay đổi liên kết của chính mình');
    }

    // Trường hợp 1: Hủy liên kết node (targetPersonId === null)
    if (!targetPersonId) {
      if (!member.personId) {
        return member;
      }
      const oldPersonId = member.personId;
      const updated = await this.prisma.$transaction(async (tx) => {
        await tx.person.update({
          where: { id: oldPersonId },
          data: { accountStatus: 'UNCLAIMED' },
        });
        return tx.familyTreeMember.update({
          where: { id: memberId },
          data: { personId: null },
          include: { person: true },
        });
      });

      await this.audit.record({
        actorUserId: actorId,
        familyTreeId: ftId,
        action: 'MEMBER_PERSON.UNLINK',
        entityType: 'FamilyTreeMember',
        entityId: memberId,
        beforeData: { personId: oldPersonId },
        afterData: { personId: null },
        ip,
      });

      return updated;
    }

    // Trường hợp 2: Gán nhân vật mục tiêu
    if (member.personId === targetPersonId) {
      return member;
    }

    const targetPerson = await this.prisma.person.findFirst({
      where: { id: targetPersonId, familyTreeId: ftId },
    });
    if (!targetPerson) {
      throw new NotFoundException('Nhân vật không tồn tại trong gia phả');
    }

    const existingClaim = await this.prisma.familyTreeMember.findFirst({
      where: {
        familyTreeId: ftId,
        personId: targetPersonId,
        id: { not: memberId },
      },
    });
    if (existingClaim || (targetPerson.accountStatus === 'CLAIMED' && targetPersonId !== member.personId)) {
      throw new ConflictException('Nhân vật này đã được liên kết với một tài khoản khác');
    }

    const oldPersonId = member.personId;

    const updated = await this.prisma.$transaction(async (tx) => {
      if (oldPersonId && oldPersonId !== targetPersonId) {
        await tx.person.update({
          where: { id: oldPersonId },
          data: { accountStatus: 'UNCLAIMED' },
        });
      }
      await tx.person.update({
        where: { id: targetPersonId },
        data: { accountStatus: 'CLAIMED' },
      });
      return tx.familyTreeMember.update({
        where: { id: memberId },
        data: { personId: targetPersonId },
        include: { person: true },
      });
    });

    await this.audit.record({
      actorUserId: actorId,
      familyTreeId: ftId,
      action: 'MEMBER_PERSON.LINK',
      entityType: 'FamilyTreeMember',
      entityId: memberId,
      beforeData: { personId: oldPersonId },
      afterData: { personId: targetPersonId },
      ip,
    });

    return updated;
  }
}
