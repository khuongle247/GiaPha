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
import { ContentService } from './content.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  FtMembershipGuard,
  FtRoles,
  OptionalJwtAuthGuard,
} from '../../common/guards/ft-membership.guard';
import {
  CreateEventDto,
  UpdateEventDto,
  CreateNewsDto,
  UpdateNewsDto,
  CreateCommentDto,
  ToggleLikeDto,
} from './dto/content.dto';

@Controller('family-trees/:ftId/events')
@UseGuards(OptionalJwtAuthGuard, FtMembershipGuard)
export class EventsController {
  constructor(private content: ContentService) {}
  private a(req: any) { return { userId: req.user.id }; }

  @Get()
  list(@Param('ftId') ftId: string) {
    return this.content.list(ftId, 'events');
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @FtRoles('ADMIN', 'OWNER')
  create(@Param('ftId') ftId: string, @Request() req: any, @Body() dto: CreateEventDto) {
    return this.content.create(ftId, 'events', this.a(req), req.ip ?? null, dto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @FtRoles('ADMIN', 'OWNER')
  update(@Param('ftId') ftId: string, @Param('id') id: string, @Request() req: any, @Body() dto: UpdateEventDto) {
    return this.content.update(ftId, 'events', id, this.a(req), req.ip ?? null, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @FtRoles('ADMIN', 'OWNER')
  remove(@Param('ftId') ftId: string, @Param('id') id: string, @Request() req: any) {
    return this.content.remove(ftId, 'events', id, this.a(req), req.ip ?? null);
  }
}

@Controller('family-trees/:ftId/news')
@UseGuards(OptionalJwtAuthGuard, FtMembershipGuard)
export class NewsController {
  constructor(private content: ContentService) {}
  private a(req: any) { return { userId: req.user.id }; }

  /**
   * Bảng tin mạng xã hội dòng họ:
   * ADMIN/OWNER thấy cả bản nháp, VIEWER/EDITOR/người xem công khai chỉ thấy bài đã xuất bản.
   * Kèm theo likedByMe, likeCount, commentCount và danh tính người đăng/bình luận.
   */
  @Get()
  list(@Param('ftId') ftId: string, @Request() req: any) {
    const role = req.ftContext.role as string;
    const onlyPublished = ['PUBLIC_READ', 'VIEWER', 'EDITOR'].includes(role);
    const currentUserId = req.user?.id;
    return this.content.list(ftId, 'news', onlyPublished, currentUserId);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @FtRoles('VIEWER', 'EDITOR', 'ADMIN', 'OWNER')
  create(@Param('ftId') ftId: string, @Request() req: any, @Body() dto: CreateNewsDto) {
    return this.content.create(ftId, 'news', this.a(req), req.ip ?? null, dto, req.ftContext.role);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @FtRoles('VIEWER', 'EDITOR', 'ADMIN', 'OWNER')
  update(
    @Param('ftId') ftId: string,
    @Param('id') id: string,
    @Request() req: any,
    @Body() dto: UpdateNewsDto,
  ) {
    return this.content.update(ftId, 'news', id, this.a(req), req.ip ?? null, dto, req.ftContext.role);
  }

  @Post(':id/publish')
  @UseGuards(JwtAuthGuard)
  @FtRoles('ADMIN', 'OWNER')
  publish(@Param('ftId') ftId: string, @Param('id') id: string, @Request() req: any) {
    return this.content.publish(ftId, 'news', id, this.a(req), req.ip ?? null);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @FtRoles('VIEWER', 'EDITOR', 'ADMIN', 'OWNER')
  remove(@Param('ftId') ftId: string, @Param('id') id: string, @Request() req: any) {
    return this.content.remove(ftId, 'news', id, this.a(req), req.ip ?? null, req.ftContext.role);
  }

  @Post(':id/like')
  @UseGuards(JwtAuthGuard)
  @FtRoles('VIEWER', 'EDITOR', 'ADMIN', 'OWNER')
  toggleLike(
    @Param('ftId') ftId: string,
    @Param('id') id: string,
    @Request() req: any,
    @Body() dto: ToggleLikeDto,
  ) {
    return this.content.toggleLike(ftId, id, req.user.id, dto?.type);
  }

  @Get(':id/likes')
  @UseGuards(JwtAuthGuard)
  @FtRoles('VIEWER', 'EDITOR', 'ADMIN', 'OWNER')
  listLikes(@Param('ftId') ftId: string, @Param('id') id: string) {
    return this.content.listLikes(ftId, id);
  }

  @Post(':id/comments')
  @UseGuards(JwtAuthGuard)
  @FtRoles('VIEWER', 'EDITOR', 'ADMIN', 'OWNER')
  addComment(
    @Param('ftId') ftId: string,
    @Param('id') id: string,
    @Request() req: any,
    @Body() dto: CreateCommentDto,
  ) {
    return this.content.addComment(ftId, id, req.user.id, dto.content, dto.parentId);
  }

  @Delete(':id/comments/:commentId')
  @UseGuards(JwtAuthGuard)
  @FtRoles('VIEWER', 'EDITOR', 'ADMIN', 'OWNER')
  removeComment(
    @Param('ftId') ftId: string,
    @Param('id') id: string,
    @Param('commentId') commentId: string,
    @Request() req: any,
  ) {
    return this.content.removeComment(ftId, id, commentId, req.user.id, req.ftContext.role);
  }
}