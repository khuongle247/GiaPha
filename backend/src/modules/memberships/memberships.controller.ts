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
import { IsIn, IsOptional, IsString } from 'class-validator';
import { MembershipsService } from './memberships.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  FtMembershipGuard,
  FtRoles,
} from '../../common/guards/ft-membership.guard';

export class ChangeRoleDto {
  @IsIn(['ADMIN', 'EDITOR', 'VIEWER'])
  role!: 'ADMIN' | 'EDITOR' | 'VIEWER';
}

export class ClaimPersonDto {
  @IsString({ message: 'Thiếu mã nhân vật (personId)' })
  personId!: string;
}

export class LinkPersonDto {
  @IsOptional()
  @IsString()
  personId?: string | null;
}

@Controller('family-trees/:ftId/members')
@UseGuards(JwtAuthGuard, FtMembershipGuard)
export class MembershipsController {
  constructor(private membershipsService: MembershipsService) {}

  @Get()
  async list(@Param('ftId') ftId: string) {
    return this.membershipsService.list(ftId);
  }

  @Post('claim')
  async claim(
    @Param('ftId') ftId: string,
    @Request() req: any,
    @Body() dto: ClaimPersonDto,
  ) {
    return this.membershipsService.claimPerson(
      ftId,
      req.user.id,
      req.ip ?? null,
      dto.personId,
    );
  }

  @Patch(':memberId/link-person')
  @FtRoles('ADMIN', 'OWNER')
  async linkPerson(
    @Param('ftId') ftId: string,
    @Param('memberId') memberId: string,
    @Request() req: any,
    @Body() dto: LinkPersonDto,
  ) {
    return this.membershipsService.linkPerson(
      ftId,
      memberId,
      req.user.id,
      req.ip ?? null,
      dto.personId ?? null,
    );
  }

  @Patch(':memberId')
  @FtRoles('ADMIN', 'OWNER')
  async changeRole(
    @Param('ftId') ftId: string,
    @Param('memberId') memberId: string,
    @Request() req: any,
    @Body() dto: ChangeRoleDto,
  ) {
    return this.membershipsService.changeRole(
      ftId,
      memberId,
      req.user.id,
      req.ip ?? null,
      dto.role as never,
    );
  }

  @Delete(':memberId')
  @FtRoles('ADMIN', 'OWNER')
  async removeMember(
    @Param('ftId') ftId: string,
    @Param('memberId') memberId: string,
    @Request() req: any,
  ) {
    return this.membershipsService.removeMember(ftId, memberId, req.user.id, req.ip ?? null);
  }
}

/** Hỗ trợ trực tiếp POST /family-trees/:ftId/claim */
@Controller('family-trees/:ftId/claim')
@UseGuards(JwtAuthGuard, FtMembershipGuard)
export class DirectClaimController {
  constructor(private membershipsService: MembershipsService) {}

  @Post()
  async claim(
    @Param('ftId') ftId: string,
    @Request() req: any,
    @Body() dto: ClaimPersonDto,
  ) {
    return this.membershipsService.claimPerson(
      ftId,
      req.user.id,
      req.ip ?? null,
      dto.personId,
    );
  }
}