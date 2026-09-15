import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { PersonsService } from './persons.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  FtMembershipGuard,
  FtRoles,
  OptionalJwtAuthGuard,
} from '../../common/guards/ft-membership.guard';
import { CreatePersonDto, UpdatePersonDto } from './dto/person.dto';

@Controller('family-trees/:ftId/persons')
@UseGuards(OptionalJwtAuthGuard, FtMembershipGuard)
export class PersonsController {
  constructor(private personsService: PersonsService) {}

  private actor(req: any) {
    return {
      userId: req.user?.id as string,
      role: req.ftContext?.role as string,
      settings: ((req.ftContext?.tree?.settings ?? {}) as Record<string, unknown>),
    };
  }

  @Get()
  async list(@Param('ftId') ftId: string, @Request() req: any) {
    const publicRead = req.ftContext.role === 'PUBLIC_READ';
    return this.personsService.list(ftId, publicRead);
  }

  @Get('search')
  async search(
    @Param('ftId') ftId: string,
    @Query('q') q?: string,
  ) {
    return this.personsService.search(ftId, q ?? '');
  }

  @Get(':pid')
  async getOne(@Param('ftId') ftId: string, @Param('pid') pid: string, @Request() req: any) {
    const publicRead = req.ftContext.role === 'PUBLIC_READ';
    return this.personsService.getOne(ftId, pid, publicRead);
  }

  @Get(':pid/siblings')
  async getSiblings(@Param('ftId') ftId: string, @Param('pid') pid: string, @Request() req: any) {
    const publicRead = req.ftContext.role === 'PUBLIC_READ';
    return this.personsService.getSiblings(ftId, pid, publicRead);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @FtRoles('EDITOR', 'ADMIN', 'OWNER')
  async create(
    @Param('ftId') ftId: string,
    @Request() req: any,
    @Body() dto: CreatePersonDto,
  ) {
    return this.personsService.create(ftId, this.actor(req), req.ip ?? null, dto);
  }

  @Put(':pid')
  @UseGuards(JwtAuthGuard)
  @FtRoles('EDITOR', 'ADMIN', 'OWNER')
  async update(
    @Param('ftId') ftId: string,
    @Param('pid') pid: string,
    @Request() req: any,
    @Body() dto: UpdatePersonDto,
  ) {
    return this.personsService.update(ftId, pid, this.actor(req), req.ip ?? null, dto);
  }

  @Delete(':pid')
  @UseGuards(JwtAuthGuard)
  @FtRoles('ADMIN', 'OWNER')
  async remove(@Param('ftId') ftId: string, @Param('pid') pid: string, @Request() req: any) {
    return this.personsService.remove(ftId, pid, this.actor(req), req.ip ?? null);
  }
}