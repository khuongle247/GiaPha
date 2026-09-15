import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../common/audit/audit.service';
import { CreateMilestoneDto, UpdateMilestoneDto } from './dto/milestone.dto';

@Injectable()
export class MilestonesService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  async list(ftId: string) {
    return this.prisma.milestone.findMany({
      where: { familyTreeId: ftId },
      orderBy: { date: 'asc' },
    });
  }

  async create(
    ftId: string,
    actor: { userId: string },
    ip: string | null,
    dto: CreateMilestoneDto,
  ) {
    const created = await this.prisma.milestone.create({
      data: {
        familyTreeId: ftId,
        date: new Date(dto.date),
        event: dto.event.trim(),
        icon: dto.icon,
        createdByUserId: actor.userId,
      },
    });

    await this.audit.record({
      actorUserId: actor.userId,
      familyTreeId: ftId,
      action: 'MILESTONE.CREATE',
      entityType: 'Milestone',
      entityId: created.id,
      afterData: { date: dto.date, event: dto.event, icon: dto.icon },
      ip,
    });

    return created;
  }

  async update(
    ftId: string,
    id: string,
    actor: { userId: string },
    ip: string | null,
    dto: UpdateMilestoneDto,
  ) {
    const before = await this.prisma.milestone.findFirst({
      where: { id, familyTreeId: ftId },
    });
    if (!before) throw new NotFoundException('Cột mốc không tồn tại');

    const updated = await this.prisma.milestone.update({
      where: { id },
      data: {
        date: dto.date ? new Date(dto.date) : undefined,
        event: dto.event?.trim(),
        icon: dto.icon,
      },
    });

    await this.audit.record({
      actorUserId: actor.userId,
      familyTreeId: ftId,
      action: 'MILESTONE.UPDATE',
      entityType: 'Milestone',
      entityId: id,
      beforeData: { date: before.date, event: before.event, icon: before.icon },
      afterData: { date: updated.date, event: updated.event, icon: updated.icon },
      ip,
    });

    return updated;
  }

  async remove(ftId: string, id: string, actor: { userId: string }, ip: string | null) {
    const before = await this.prisma.milestone.findFirst({
      where: { id, familyTreeId: ftId },
      select: { id: true, event: true },
    });
    if (!before) throw new NotFoundException('Cột mốc không tồn tại');

    await this.prisma.milestone.delete({ where: { id } });

    await this.audit.record({
      actorUserId: actor.userId,
      familyTreeId: ftId,
      action: 'MILESTONE.DELETE',
      entityType: 'Milestone',
      entityId: id,
      beforeData: { event: before.event },
      ip,
    });

    return { message: 'Đã xóa cột mốc' };
  }
}