import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { RelationshipsService } from './relationships.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  FtMembershipGuard,
  FtRoles,
  OptionalJwtAuthGuard,
} from '../../common/guards/ft-membership.guard';
import { CreateRelationshipDto } from './dto/relationship.dto';

@Controller('family-trees/:ftId/relationships')
@UseGuards(OptionalJwtAuthGuard, FtMembershipGuard)
export class RelationshipsController {
  constructor(private relService: RelationshipsService) {}

  /** Dữ liệu để vẽ cây: cho phép đọc ẩn danh nếu cây PUBLIC */
  @Get('tree-data')
  async treeData(@Param('ftId') ftId: string, @Request() req: any) {
    const publicRead = req.ftContext.role === 'PUBLIC_READ';
    return this.relService.treeData(ftId, publicRead);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @FtRoles('EDITOR', 'ADMIN', 'OWNER')
  async create(
    @Param('ftId') ftId: string,
    @Request() req: any,
    @Body() dto: CreateRelationshipDto,
  ) {
    return this.relService.create(ftId, { userId: req.user.id }, req.ip ?? null, dto);
  }

  @Delete(':rid')
  @UseGuards(JwtAuthGuard)
  @FtRoles('EDITOR', 'ADMIN', 'OWNER')
  async remove(
    @Param('ftId') ftId: string,
    @Param('rid') rid: string,
    @Request() req: any,
  ) {
    return this.relService.remove(ftId, rid, { userId: req.user.id }, req.ip ?? null);
  }
}