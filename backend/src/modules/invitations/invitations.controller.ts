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
import { InvitationsService } from './invitations.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  FtMembershipGuard,
  FtRoles,
} from '../../common/guards/ft-membership.guard';
import { CreateInvitationDto } from './dto/invitation.dto';

/** Lời mời quản trị trong phạm vi gia phả */
@Controller('family-trees/:ftId/invitations')
@UseGuards(JwtAuthGuard, FtMembershipGuard)
export class AdminInvitationsController {
  constructor(private invService: InvitationsService) {}

  @Get()
  @FtRoles('ADMIN', 'OWNER')
  async listAll(@Param('ftId') ftId: string) {
    return this.invService.listAll(ftId);
  }

  @Post()
  @FtRoles('ADMIN', 'OWNER')
  async create(
    @Param('ftId') ftId: string,
    @Request() req: any,
    @Body() dto: CreateInvitationDto,
  ) {
    return this.invService.create(ftId, req.user.id, req.ip ?? null, dto);
  }

  @Delete(':invitationId')
  @FtRoles('ADMIN', 'OWNER')
  async cancel(
    @Param('ftId') ftId: string,
    @Param('invitationId') invitationId: string,
    @Request() req: any,
  ) {
    return this.invService.cancel(ftId, invitationId, req.user.id, req.ip ?? null);
  }
}

/** Quản lý Link tham gia nhóm (Group Join Link) */
@Controller('family-trees/:ftId/group-invite')
@UseGuards(JwtAuthGuard, FtMembershipGuard)
export class GroupInviteController {
  constructor(private invService: InvitationsService) {}

  @Get()
  async get(@Param('ftId') ftId: string) {
    return this.invService.getGroupInvite(ftId);
  }

  @Post('regenerate')
  @FtRoles('ADMIN', 'OWNER')
  async regenerate(@Param('ftId') ftId: string, @Request() req: any) {
    return this.invService.regenerateGroupInvite(ftId, req.user.id, req.ip ?? null);
  }

  @Patch('toggle')
  @FtRoles('OWNER', 'ADMIN')
  async togglePatch(
    @Param('ftId') ftId: string,
    @Body('enabled') enabled: boolean,
    @Request() req: any,
  ) {
    return this.invService.toggleGroupInvite(ftId, enabled, req.user.id, req.ip ?? null);
  }

  @Post('toggle')
  @FtRoles('OWNER', 'ADMIN')
  async togglePost(
    @Param('ftId') ftId: string,
    @Body('enabled') enabled: boolean,
    @Request() req: any,
  ) {
    return this.invService.toggleGroupInvite(ftId, enabled, req.user.id, req.ip ?? null);
  }
}

/** Nhận lời mời bằng token hoặc group link — preview công khai */
@Controller('invitations')
export class PublicInvitationsController {
  constructor(private invService: InvitationsService) {}

  @Get('group/:code')
  async previewGroup(@Param('code') code: string) {
    return this.invService.previewGroupInvite(code);
  }

  @Post('group/:code/accept')
  @UseGuards(JwtAuthGuard)
  async acceptGroup(@Param('code') code: string, @Request() req: any) {
    return this.invService.acceptGroupInvite(code, req.user.id, req.ip ?? null);
  }

  @Get(':token')
  async preview(@Param('token') token: string) {
    return this.invService.preview(token);
  }

  @Post(':token/accept')
  @UseGuards(JwtAuthGuard)
  async accept(@Param('token') token: string, @Request() req: any) {
    return this.invService.accept(token, req.user.id, req.ip ?? null);
  }

  @Post(':token/reject')
  @UseGuards(JwtAuthGuard)
  async reject(@Param('token') token: string, @Request() req: any) {
    const maybeUser = (req as any).user;
    return this.invService.reject(token, maybeUser?.id ?? null, req.ip ?? null);
  }
}