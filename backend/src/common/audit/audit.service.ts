import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export interface AuditEntry {
  actorUserId?: string | null;
  familyTreeId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  beforeData?: unknown;
  afterData?: unknown;
  ip?: string | null;
}

/**
 * Ghi audit log ra DB. Thất bại khi ghi không được phép làm hỏng request chính:
 * bắt lỗi và chỉ log console.
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger('AuditTrail');

  constructor(private prisma: PrismaService) {}

  async record(entry: AuditEntry): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          actorUserId: entry.actorUserId ?? null,
          familyTreeId: entry.familyTreeId ?? null,
          action: entry.action,
          entityType: entry.entityType,
          entityId: entry.entityId,
          beforeData: (entry.beforeData ?? undefined) as never,
          afterData: (entry.afterData ?? undefined) as never,
          ip: entry.ip ?? null,
        },
      });
    } catch (err) {
      this.logger.warn(
        `Không ghi được audit log [${entry.action}] entity=${entry.entityId}: ${String(err)}`,
      );
    }
  }
}
