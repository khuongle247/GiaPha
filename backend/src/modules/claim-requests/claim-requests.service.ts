import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ClaimRequestStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../common/audit/audit.service';
import { CreateClaimRequestDto } from './dto/claim-request.dto';

@Injectable()
export class ClaimRequestsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  /**
   * Tạo yêu cầu xác nhận "Đây là tôi" (ClaimRequest)
   * Enforces: Tenant isolation, Invariant 1 (No multi-claim for user), Invariant 2 (Max 1 pending claim per person/user)
   */
  async create(
    ftId: string,
    userId: string,
    ip: string | null,
    dto: CreateClaimRequestDto,
  ) {
    // 1. Verify family tree exists and not deleted
    const tree = await this.prisma.familyTree.findFirst({
      where: { id: ftId, deletedAt: null },
      select: { id: true, name: true, privacy: true, settings: true },
    });
    if (!tree) {
      throw new NotFoundException('Gia phả không tồn tại');
    }

    // 1b. Membership & Privacy/Invite Validation
    const userMember = await this.prisma.familyTreeMember.findUnique({
      where: { familyTreeId_userId: { familyTreeId: ftId, userId } },
      select: { id: true, personId: true, status: true, role: true },
    });
    const isActiveMember = userMember?.status === 'ACTIVE';

    if (!isActiveMember && (tree.privacy === 'PRIVATE' || tree.privacy === 'FAMILY_ONLY')) {
      if (!dto.inviteCode || typeof dto.inviteCode !== 'string') {
        throw new ForbiddenException('Bạn cần có liên kết mời hợp lệ để gửi yêu cầu tham gia gia phả này');
      }
      const groupInvite = (tree.settings as any)?.groupInvite;
      if (!groupInvite || groupInvite.enabled === false || groupInvite.code !== dto.inviteCode.trim()) {
        throw new ForbiddenException('Mã mời tham gia không hợp lệ hoặc đã bị tạm khóa');
      }
    }

    // 2. Tenant Isolation: Verify person strictly belongs to this familyTreeId
    const person = await this.prisma.person.findFirst({
      where: { id: dto.personId, familyTreeId: ftId },
      select: { id: true, firstName: true, lastName: true, accountStatus: true, familyTreeId: true },
    });
    if (!person) {
      throw new NotFoundException('Nhân vật không thuộc gia phả này');
    }

    // 3. Verify person is not already CLAIMED
    if (person.accountStatus === 'CLAIMED') {
      throw new ConflictException('Nhân vật này đã được liên kết với một tài khoản khác');
    }

    // 4. Verify no other membership already links this person
    const existingLinkedMember = await this.prisma.familyTreeMember.findFirst({
      where: { personId: dto.personId },
      select: { id: true },
    });
    if (existingLinkedMember) {
      throw new ConflictException('Nhân vật này đã được liên kết với một tài khoản khác');
    }

    // 5. Invariant 2: Verify no PENDING claim request exists for this person
    const pendingForPerson = await this.prisma.claimRequest.findFirst({
      where: { personId: dto.personId, status: 'PENDING' },
      select: { id: true, userId: true },
    });
    if (pendingForPerson) {
      if (pendingForPerson.userId === userId) {
        throw new ConflictException('Bạn đã gửi yêu cầu cho nhân vật này và đang chờ duyệt');
      }
      throw new ConflictException('Đã có yêu cầu xác nhận đang chờ duyệt cho nhân vật này');
    }

    // 6. Verify this user does not already have a linked person in this tree
    if (userMember?.personId) {
      throw new ConflictException('Tài khoản của bạn đã được liên kết với một nhân vật trong gia phả');
    }

    // 7. Verify user does not already have another PENDING claim request in this tree
    const userPendingInTree = await this.prisma.claimRequest.findFirst({
      where: { familyTreeId: ftId, userId, status: 'PENDING' },
      select: { id: true },
    });
    if (userPendingInTree) {
      throw new ConflictException('Bạn đã có một yêu cầu xác nhận đang chờ duyệt trong gia phả này');
    }

    // 8. Create ClaimRequest
    try {
      const claimRequest = await this.prisma.claimRequest.create({
        data: {
          familyTreeId: ftId,
          userId,
          personId: dto.personId,
          status: 'PENDING',
          note: dto.note?.trim() ?? null,
        },
        include: {
          person: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              gender: true,
              generation: true,
              birthOrder: true,
            },
          },
        },
      });

      await this.audit.record({
        actorUserId: userId,
        familyTreeId: ftId,
        action: 'CLAIM_REQUEST.CREATE',
        entityType: 'ClaimRequest',
        entityId: claimRequest.id,
        afterData: {
          personId: dto.personId,
          personName: `${person.lastName ?? ''} ${person.firstName}`.trim(),
          note: dto.note ?? null,
        },
        ip,
      });

      return claimRequest;
    } catch (e: any) {
      // Catch DB-level partial unique index violations (PostgreSQL error 23505)
      if (e?.code === 'P2002' || e?.message?.includes('unique_pending_claim')) {
        throw new ConflictException('Đã có yêu cầu xác nhận đang chờ duyệt cho nhân vật hoặc tài khoản này');
      }
      throw e;
    }
  }

  /**
   * Người dùng hủy yêu cầu PENDING của chính mình
   */
  async cancel(ftId: string, claimRequestId: string, userId: string, ip: string | null) {
    const req = await this.prisma.claimRequest.findFirst({
      where: { id: claimRequestId, familyTreeId: ftId },
    });
    if (!req) {
      throw new NotFoundException('Yêu cầu xác nhận không tồn tại');
    }
    if (req.userId !== userId) {
      throw new ForbiddenException('Bạn không có quyền hủy yêu cầu của người khác');
    }
    if (req.status !== 'PENDING') {
      throw new BadRequestException('Chỉ có thể hủy yêu cầu đang ở trạng thái chờ duyệt');
    }

    const updated = await this.prisma.claimRequest.update({
      where: { id: claimRequestId },
      data: { status: 'CANCELLED' },
    });

    await this.audit.record({
      actorUserId: userId,
      familyTreeId: ftId,
      action: 'CLAIM_REQUEST.CANCEL',
      entityType: 'ClaimRequest',
      entityId: claimRequestId,
      afterData: { status: 'CANCELLED' },
      ip,
    });

    return updated;
  }

  /**
   * Danh sách yêu cầu xác nhận dành cho Owner/Admin
   */
  async list(ftId: string, status?: ClaimRequestStatus) {
    return this.prisma.claimRequest.findMany({
      where: {
        familyTreeId: ftId,
        ...(status ? { status } : {}),
      },
      include: {
        user: {
          select: { id: true, email: true, fullName: true, avatar: true },
        },
        person: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            gender: true,
            generation: true,
            birthOrder: true,
            avatar: true,
            accountStatus: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  /**
   * Lấy yêu cầu PENDING hiện tại của user trong tree (nếu có)
   */
  async getMyPending(ftId: string, userId: string) {
    return this.prisma.claimRequest.findFirst({
      where: { familyTreeId: ftId, userId, status: 'PENDING' },
      include: {
        person: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            gender: true,
            generation: true,
            birthOrder: true,
          },
        },
      },
    });
  }

  /**
   * Phê duyệt ClaimRequest (Chỉ OWNER / ADMIN)
   * TUÂN THỦ NGHIÊM NGẶT INVARIANT 3 (10-Step Interactive Transaction, All-or-Nothing Rollback)
   */
  async approve(
    ftId: string,
    claimRequestId: string,
    reviewerId: string,
    ip: string | null,
  ) {
    const result = await this.prisma.$transaction(async (tx) => {
      // 1. Atomic state transition upfront: PENDING -> APPROVED
      const updateResult = await tx.claimRequest.updateMany({
        where: {
          id: claimRequestId,
          familyTreeId: ftId,
          status: 'PENDING',
        },
        data: {
          status: 'APPROVED',
          reviewedBy: reviewerId,
          reviewedAt: new Date(),
        },
      });

      if (updateResult.count === 0) {
        throw new ConflictException(
          'Yêu cầu xác nhận không ở trạng thái chờ duyệt hoặc đã được xử lý bởi quản trị viên khác',
        );
      }

      // 2. Load locked claim request
      const req = await tx.claimRequest.findFirst({
        where: { id: claimRequestId, familyTreeId: ftId },
        include: {
          person: true,
          user: { select: { id: true, email: true, fullName: true } },
        },
      });
      if (!req) {
        throw new NotFoundException('Yêu cầu xác nhận không tồn tại trong gia phả này');
      }

      // 3. Verify Person still belongs to this familyTreeId
      const person = await tx.person.findFirst({
        where: { id: req.personId, familyTreeId: ftId },
      });
      if (!person) {
        throw new NotFoundException('Nhân vật không còn tồn tại trong gia phả này');
      }

      // 4. Verify Person is still UNCLAIMED
      if (person.accountStatus === 'CLAIMED') {
        throw new ConflictException('Nhân vật này đã được liên kết với một tài khoản khác');
      }

      // 5. Verify Person is not already linked to another active member
      const existingPersonMember = await tx.familyTreeMember.findFirst({
        where: { personId: req.personId, status: 'ACTIVE' },
      });
      if (existingPersonMember) {
        throw new ConflictException('Nhân vật này đã được liên kết với một thành viên khác');
      }

      // 6. Verify User does not already have another linked person in this tree
      const existingUserMember = await tx.familyTreeMember.findUnique({
        where: { familyTreeId_userId: { familyTreeId: ftId, userId: req.userId } },
      });
      if (existingUserMember?.personId && existingUserMember.personId !== req.personId) {
        throw new ConflictException('Tài khoản người yêu cầu đã được liên kết với một nhân vật khác trong gia phả');
      }

      // 7. Link Person to existing member OR create new member (preserving existing role like VIEWER)
      let memberRecord;
      if (existingUserMember) {
        memberRecord = await tx.familyTreeMember.update({
          where: { id: existingUserMember.id },
          data: {
            personId: req.personId,
            status: 'ACTIVE',
          },
        });
      } else {
        memberRecord = await tx.familyTreeMember.create({
          data: {
            familyTreeId: ftId,
            userId: req.userId,
            personId: req.personId,
            role: 'EDITOR',
            status: 'ACTIVE',
          },
        });
      }

      // 8. Set Person.accountStatus = CLAIMED
      await tx.person.update({
        where: { id: req.personId },
        data: { accountStatus: 'CLAIMED' },
      });

      return { approvedRequest: req, memberRecord };
    });

    await this.audit.record({
      actorUserId: reviewerId,
      familyTreeId: ftId,
      action: 'CLAIM_REQUEST.APPROVE',
      entityType: 'ClaimRequest',
      entityId: claimRequestId,
      afterData: {
        personId: result.approvedRequest.personId,
        claimantUserId: result.approvedRequest.userId,
        memberId: result.memberRecord.id,
      },
      ip,
    });

    return result.approvedRequest;
  }

  /**
   * Từ chối ClaimRequest (Chỉ OWNER / ADMIN)
   */
  async reject(
    ftId: string,
    claimRequestId: string,
    reviewerId: string,
    ip: string | null,
  ) {
    const req = await this.prisma.claimRequest.findFirst({
      where: { id: claimRequestId, familyTreeId: ftId },
    });
    if (!req) {
      throw new NotFoundException('Yêu cầu xác nhận không tồn tại');
    }
    if (req.status !== 'PENDING') {
      throw new BadRequestException('Chỉ có thể từ chối yêu cầu đang ở trạng thái chờ duyệt');
    }

    const updated = await this.prisma.claimRequest.update({
      where: { id: claimRequestId },
      data: {
        status: 'REJECTED',
        reviewedBy: reviewerId,
        reviewedAt: new Date(),
      },
      include: {
        person: true,
        user: { select: { id: true, email: true, fullName: true } },
      },
    });

    await this.audit.record({
      actorUserId: reviewerId,
      familyTreeId: ftId,
      action: 'CLAIM_REQUEST.REJECT',
      entityType: 'ClaimRequest',
      entityId: claimRequestId,
      afterData: { status: 'REJECTED', reviewerId },
      ip,
    });

    return updated;
  }
}
