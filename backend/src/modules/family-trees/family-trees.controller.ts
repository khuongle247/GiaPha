import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { FamilyTreesService } from './family-trees.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  FtMembershipGuard,
  FtRoles,
  OptionalJwtAuthGuard,
} from '../../common/guards/ft-membership.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CreateFamilyTreeDto } from './dto/create-family-tree.dto';
import {
  UpdateFamilyTreeDto,
  UpdateSettingsDto,
  TransferOwnershipDto,
} from './dto/update-family-tree.dto';

@Controller('family-trees')
export class FamilyTreesController {
  constructor(private treesService: FamilyTreesService) {}

  private clientIp(req: any): string | null {
    return req?.ip ?? null;
  }

  /** Tạo gia phả mới → người tạo thành OWNER */
  @Post()
  @UseGuards(JwtAuthGuard)
  async create(
    @CurrentUser() user: any,
    @Request() req: any,
    @Body() dto: CreateFamilyTreeDto,
  ) {
    return this.treesService.create(user.id, this.clientIp(req), dto);
  }

  /** Gia phả của tôi */
  @Get('my')
  @UseGuards(JwtAuthGuard)
  async listMine(@CurrentUser() user: any) {
    return this.treesService.listMine(user.id);
  }

  /** Danh sách gia phả công khai – không cần đăng nhập */
  @Get('discover')
  async discover() {
    return this.treesService.discover();
  }

  /** Chi tiết 1 gia phả: PUBLIC cho phép xem ẩn danh */
  @Get(':ftId')
  @UseGuards(OptionalJwtAuthGuard, FtMembershipGuard)
  async getById(@Param('ftId') ftId: string) {
    return this.treesService.getById(ftId);
  }

  /** Cập nhật thông tin chung — chỉ OWNER */
  @Patch(':ftId')
  @UseGuards(JwtAuthGuard, FtMembershipGuard)
  @FtRoles('OWNER')
  async update(
    @Param('ftId') ftId: string,
    @CurrentUser() user: any,
    @Request() req: any,
    @Body() dto: UpdateFamilyTreeDto,
  ) {
    return this.treesService.update(ftId, user.id, this.clientIp(req), dto);
  }

  /** Cài đặt riêng tư/soạn thảo — chỉ OWNER */
  @Patch(':ftId/settings')
  @UseGuards(JwtAuthGuard, FtMembershipGuard)
  @FtRoles('OWNER')
  async updateSettings(
    @Param('ftId') ftId: string,
    @CurrentUser() user: any,
    @Request() req: any,
    @Body() dto: UpdateSettingsDto,
  ) {
    const patch: Record<string, unknown> = { ...dto };
    return this.treesService.updateSettings(ftId, user.id, this.clientIp(req), patch);
  }

  /** Chuyển quyền sở hữu — chỉ OWNER hiện tại */
  @Post(':ftId/transfer-ownership')
  @UseGuards(JwtAuthGuard, FtMembershipGuard)
  @FtRoles('OWNER')
  async transferOwnership(
    @Param('ftId') ftId: string,
    @CurrentUser() user: any,
    @Request() req: any,
    @Body() dto: TransferOwnershipDto,
  ) {
    return this.treesService.transferOwnership(
      ftId,
      user.id,
      this.clientIp(req),
      dto.newOwnerUserId,
    );
  }

  /** Xóa (soft-delete) gia phả — chỉ OWNER */
  @Delete(':ftId')
  @UseGuards(JwtAuthGuard, FtMembershipGuard)
  @FtRoles('OWNER')
  async softDelete(
    @Param('ftId') ftId: string,
    @CurrentUser() user: any,
    @Request() req: any,
  ) {
    return this.treesService.softDelete(ftId, user.id, this.clientIp(req));
  }
}