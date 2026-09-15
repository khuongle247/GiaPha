import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ClaimRequestStatus } from '@prisma/client';
import { ClaimRequestsService } from './claim-requests.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  FtMembershipGuard,
  FtRoles,
} from '../../common/guards/ft-membership.guard';
import { CreateClaimRequestDto } from './dto/claim-request.dto';

@Controller('family-trees/:ftId/claim-requests')
@UseGuards(JwtAuthGuard)
export class ClaimRequestsController {
  constructor(private claimService: ClaimRequestsService) {}

  /** Tạo yêu cầu xác nhận nhân vật "Đây là tôi" */
  @Post()
  async create(
    @Param('ftId') ftId: string,
    @Request() req: any,
    @Body() dto: CreateClaimRequestDto,
  ) {
    return this.claimService.create(ftId, req.user.id, req.ip ?? null, dto);
  }

  /** Lấy yêu cầu PENDING của chính tài khoản đang đăng nhập */
  @Get('my-pending')
  async getMyPending(@Param('ftId') ftId: string, @Request() req: any) {
    return this.claimService.getMyPending(ftId, req.user.id);
  }

  /** Danh sách yêu cầu xác nhận dành cho Ban Quản Trị dòng họ (OWNER / ADMIN) */
  @Get()
  @UseGuards(FtMembershipGuard)
  @FtRoles('OWNER', 'ADMIN')
  async list(
    @Param('ftId') ftId: string,
    @Query('status') status?: ClaimRequestStatus,
  ) {
    return this.claimService.list(ftId, status);
  }

  /** Người dùng hủy yêu cầu PENDING của chính mình */
  @Post(':id/cancel')
  async cancel(
    @Param('ftId') ftId: string,
    @Param('id') id: string,
    @Request() req: any,
  ) {
    return this.claimService.cancel(ftId, id, req.user.id, req.ip ?? null);
  }

  /** Phê duyệt yêu cầu xác nhận danh tính (Chỉ OWNER / ADMIN) */
  @Post(':id/approve')
  @UseGuards(FtMembershipGuard)
  @FtRoles('OWNER', 'ADMIN')
  async approve(
    @Param('ftId') ftId: string,
    @Param('id') id: string,
    @Request() req: any,
  ) {
    return this.claimService.approve(ftId, id, req.user.id, req.ip ?? null);
  }

  /** Từ chối yêu cầu xác nhận danh tính (Chỉ OWNER / ADMIN) */
  @Post(':id/reject')
  @UseGuards(FtMembershipGuard)
  @FtRoles('OWNER', 'ADMIN')
  async reject(
    @Param('ftId') ftId: string,
    @Param('id') id: string,
    @Request() req: any,
  ) {
    return this.claimService.reject(ftId, id, req.user.id, req.ip ?? null);
  }
}
