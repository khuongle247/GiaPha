import {
  Controller,
  Get,
  Patch,
  Body,
  Param,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  async getProfile(@CurrentUser() user: any) {
    return this.usersService.getMe(user.id);
  }

  @Patch('me')
  async updateProfile(
    @CurrentUser() user: any,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(user.id, dto);
  }

  @Get()
  async findAll(@CurrentUser() user: any) {
    if (user.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Chỉ quản trị viên nền tảng mới có quyền này');
    }
    return this.usersService.findAllSafe();
  }

  @Get(':id')
  async findOne(@CurrentUser() user: any, @Param('id') id: string) {
    if (user.role !== 'SUPER_ADMIN' && user.id !== id) {
      throw new ForbiddenException('Bạn không có quyền xem thông tin tài khoản này');
    }
    return this.usersService.findById(id);
  }
}