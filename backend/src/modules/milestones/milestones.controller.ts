import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Request,
  UseGuards,
} from '@nestjs/common';
import { MilestonesService } from './milestones.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  FtMembershipGuard,
  FtRoles,
  OptionalJwtAuthGuard,
} from '../../common/guards/ft-membership.guard';
import { CreateMilestoneDto, UpdateMilestoneDto } from './dto/milestone.dto';

@Controller('family-trees/:ftId/milestones')
@UseGuards(OptionalJwtAuthGuard, FtMembershipGuard)
export class MilestonesController {
  constructor(private milestonesService: MilestonesService) {}

  @Get()
  list(@Param('ftId') ftId: string) {
    return this.milestonesService.list(ftId);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @FtRoles('ADMIN', 'OWNER')
  create(
    @Param('ftId') ftId: string,
    @Request() req: any,
    @Body() dto: CreateMilestoneDto,
  ) {
    return this.milestonesService.create(ftId, { userId: req.user.id }, req.ip ?? null, dto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @FtRoles('ADMIN', 'OWNER')
  update(
    @Param('ftId') ftId: string,
    @Param('id') id: string,
    @Request() req: any,
    @Body() dto: UpdateMilestoneDto,
  ) {
    return this.milestonesService.update(ftId, id, { userId: req.user.id }, req.ip ?? null, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @FtRoles('ADMIN', 'OWNER')
  remove(
    @Param('ftId') ftId: string,
    @Param('id') id: string,
    @Request() req: any,
  ) {
    return this.milestonesService.remove(ftId, id, { userId: req.user.id }, req.ip ?? null);
  }
}