import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { MembersService } from './members.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CreateMemberDto } from './dto/create-member.dto';
import { UpdateMemberDto } from './dto/update-member.dto';

@Controller('members')
export class MembersController {
  constructor(private membersService: MembersService) {}

  @Get()
  async findAll() {
    return this.membersService.findAll();
  }

  @Get('tree')
  async getFamilyTree() {
    return this.membersService.getFamilyTree();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.membersService.findById(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  async create(@Body() data: CreateMemberDto) {
    return this.membersService.create(data);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  async update(
    @Param('id') id: string,
    @Body() data: UpdateMemberDto,
    @CurrentUser() user: any,
  ) {
    // IDOR Check: Non-admin users can only update their own associated member record
    if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      const member = await this.membersService.findById(id);
      if (!member || member.userId !== user.id) {
        throw new ForbiddenException('Bạn không có quyền chỉnh sửa hồ sơ của thành viên khác');
      }
    }
    return this.membersService.update(id, data);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  async remove(@Param('id') id: string) {
    return this.membersService.remove(id);
  }
}