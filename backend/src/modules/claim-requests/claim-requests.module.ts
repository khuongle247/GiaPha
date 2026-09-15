import { Module } from '@nestjs/common';
import { ClaimRequestsController } from './claim-requests.controller';
import { ClaimRequestsService } from './claim-requests.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuditModule } from '../../common/audit/audit.module';

@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [ClaimRequestsController],
  providers: [ClaimRequestsService],
  exports: [ClaimRequestsService],
})
export class ClaimRequestsModule {}
