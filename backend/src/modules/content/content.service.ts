import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../common/audit/audit.service';

export type ContentType = 'events' | 'news';
type Delegate = 'event' | 'newsItem';

@Injectable()
export class ContentService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  private model(type: ContentType): Delegate {
    return type === 'events' ? 'event' : 'newsItem';
  }

  async list(
    ftId: string,
    type: ContentType,
    onlyPublished = false,
    currentUserId?: string,
  ) {
    if (type === 'events') {
      return this.prisma.event.findMany({
        where: { familyTreeId: ftId },
        orderBy: { eventDate: 'desc' },
        take: 200,
      });
    }

    // Social Feed for News
    const posts = await this.prisma.newsItem.findMany({
      where: {
        familyTreeId: ftId,
        ...(onlyPublished ? { published: true } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        author: {
          select: {
            id: true,
            fullName: true,
            avatar: true,
            memberships: {
              where: { familyTreeId: ftId },
              select: {
                role: true,
                personId: true,
                person: {
                  select: { id: true, generation: true, avatar: true },
                },
              },
            },
          },
        },
        _count: {
          select: { comments: true },
        },
        likes: {
          select: { userId: true, type: true },
        },
        comments: {
          orderBy: { createdAt: 'asc' },
          take: 50,
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                avatar: true,
                memberships: {
                  where: { familyTreeId: ftId },
                  select: {
                    role: true,
                    personId: true,
                    person: {
                      select: { id: true, generation: true, avatar: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    return posts.map((post: any) => {
      const authorMembership = post.author?.memberships?.[0];
      const authorAvatar =
        post.author?.avatar || authorMembership?.person?.avatar || null;

      const myLike = currentUserId
        ? post.likes?.find((l: any) => l.userId === currentUserId)
        : null;

      const reactionCounts: Record<string, number> = {};
      for (const l of post.likes || []) {
        const t = l.type || 'LIKE';
        reactionCounts[t] = (reactionCounts[t] || 0) + 1;
      }
      const topReactions = Object.keys(reactionCounts).sort(
        (a, b) => reactionCounts[b] - reactionCounts[a],
      );

      const commentMap = new Map<string, any>();
      const rootComments: any[] = [];
      const allComments = (post.comments || []).map((c: any) => {
        const cmMembership = c.user?.memberships?.[0];
        const commenterAvatar =
          c.user?.avatar || cmMembership?.person?.avatar || null;
        return {
          id: c.id,
          newsItemId: c.newsItemId,
          parentId: c.parentId || null,
          content: c.content,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
          replies: [],
          author: c.user
            ? {
                userId: c.user.id,
                displayName: c.user.fullName || 'Thành viên',
                avatar: commenterAvatar,
                role: cmMembership?.role || null,
                personId: cmMembership?.personId || null,
                generation: cmMembership?.person?.generation ?? null,
              }
            : null,
        };
      });

      for (const c of allComments) {
        commentMap.set(c.id, c);
      }
      for (const c of allComments) {
        if (c.parentId && commentMap.has(c.parentId)) {
          commentMap.get(c.parentId).replies.push(c);
        } else {
          rootComments.push(c);
        }
      }

      return {
        id: post.id,
        familyTreeId: post.familyTreeId,
        title: post.title,
        content: post.content,
        coverImage: post.coverImage,
        published: post.published,
        publishedAt: post.publishedAt,
        createdAt: post.createdAt,
        updatedAt: post.updatedAt,
        authorId: post.authorId,
        author: post.author
          ? {
              userId: post.author.id,
              displayName: post.author.fullName || 'Thành viên',
              avatar: authorAvatar,
              role: authorMembership?.role || null,
              personId: authorMembership?.personId || null,
              generation: authorMembership?.person?.generation ?? null,
            }
          : null,
        likeCount: post.likes?.length ?? 0,
        commentCount: allComments.length,
        likedByMe: Boolean(myLike),
        myReaction: myLike?.type || null,
        reactionCounts,
        topReactions,
        comments: rootComments,
      };
    });
  }

  async create(
    ftId: string,
    type: ContentType,
    actor: { userId: string },
    ip: string | null,
    data: Record<string, any>,
    userRole?: string,
  ) {
    const payload: Record<string, unknown> = {
      ...data,
      familyTreeId: ftId,
      createdBy: actor.userId,
      authorId: actor.userId,
    };

    if (type === 'news') {
      delete payload.createdBy;
      // Trong mạng xã hội gia đình, mặc định bài viết được đăng ngay trừ khi người tạo (ADMIN/OWNER) chủ động lưu nháp
      if (payload.published === undefined) {
        payload.published = true;
      }
      if (payload.published === true && !payload.publishedAt) {
        payload.publishedAt = new Date();
      }

      // Tự động sinh title từ nội dung nếu không được cung cấp (phong cách post mạng xã hội)
      if (!payload.title || String(payload.title).trim() === '') {
        const contentStr = String(payload.content || '').trim();
        const firstLine = contentStr.split('\n')[0] || '';
        payload.title = firstLine.slice(0, 60).trim() || 'Bài viết dòng họ';
      }
    }

    if (type === 'events') {
      delete payload.authorId;
      payload.eventType ??= 'OTHER';
      if (!payload.eventDate) throw new BadRequestException('Thiếu ngày diễn ra sự kiện');
      payload.eventDate = new Date(payload.eventDate as string);
      delete payload.published;
    }

    if (!payload.title) throw new BadRequestException('Thiếu tiêu đề');

    const created = await (this.prisma[this.model(type)] as any).create({
      data: payload,
    });

    await this.audit.record({
      actorUserId: actor.userId,
      familyTreeId: ftId,
      action: `${type.toUpperCase()}.CREATE`,
      entityType: type === 'events' ? 'Event' : 'NewsItem',
      entityId: created.id,
      afterData: { title: created.title },
      ip,
    });

    if (type === 'news') {
      // Trả về post với đầy đủ metadata author kèm avatar từ User hoặc Person
      const user = await this.prisma.user.findUnique({
        where: { id: actor.userId },
        select: {
          id: true,
          fullName: true,
          avatar: true,
          memberships: {
            where: { familyTreeId: ftId },
            select: {
              role: true,
              personId: true,
              person: { select: { id: true, generation: true, avatar: true } },
            },
          },
        },
      });
      const m = user?.memberships?.[0];
      const authorAvatar = user?.avatar || m?.person?.avatar || null;
      return {
        ...created,
        author: user
          ? {
              userId: user.id,
              displayName: user.fullName || 'Thành viên',
              avatar: authorAvatar,
              role: m?.role || userRole || null,
              personId: m?.personId || null,
              generation: m?.person?.generation ?? null,
            }
          : null,
        likeCount: 0,
        commentCount: 0,
        likedByMe: false,
        myReaction: null,
        reactionCounts: {},
        topReactions: [],
        comments: [],
      };
    }

    return created;
  }


  async update(
    ftId: string,
    type: ContentType,
    id: string,
    actor: { userId: string },
    ip: string | null,
    data: Record<string, any>,
    userRole?: string,
  ) {
    const before = await (this.prisma[this.model(type)] as any).findFirst({
      where: { id, familyTreeId: ftId },
    });
    if (!before) throw new NotFoundException('Không tìm thấy mục nội dung');

    if (type === 'news') {
      const canEdit =
        before.authorId === actor.userId ||
        ['ADMIN', 'OWNER'].includes(userRole || '');
      if (!canEdit) {
        throw new ForbiddenException(
          'Chỉ tác giả hoặc Quản trị viên mới có quyền chỉnh sửa bài viết',
        );
      }
    }

    const patch = { ...data };
    if (type === 'news' && patch.published !== undefined) {
      patch.publishedAt = patch.published ? new Date() : null;
    }
    if (type === 'events' && patch.eventDate) {
      patch.eventDate = new Date(patch.eventDate as string);
    }
    delete patch.familyTreeId;
    delete patch.createdBy;
    delete patch.authorId;
    delete patch.createdAt;

    const updated = await (this.prisma[this.model(type)] as any).update({
      where: { id },
      data: patch,
    });

    await this.audit.record({
      actorUserId: actor.userId,
      familyTreeId: ftId,
      action: `${type.toUpperCase()}.UPDATE`,
      entityType: type === 'events' ? 'Event' : 'NewsItem',
      entityId: id,
      beforeData: { title: before.title },
      afterData: { title: updated.title },
      ip,
    });

    return updated;
  }

  async remove(
    ftId: string,
    type: ContentType,
    id: string,
    actor: { userId: string },
    ip: string | null,
    userRole?: string,
  ) {
    const row = await (this.prisma[this.model(type)] as any).findFirst({
      where: { id, familyTreeId: ftId },
      select: {
        id: true,
        title: true,
        ...(type === 'news' ? { authorId: true } : {}),
      },
    });
    if (!row) throw new NotFoundException('Không tìm thấy mục nội dung');

    if (type === 'news') {
      const canDelete =
        (row as any).authorId === actor.userId ||
        ['ADMIN', 'OWNER'].includes(userRole || '');
      if (!canDelete) {
        throw new ForbiddenException(
          'Chỉ tác giả hoặc Quản trị viên mới có quyền xóa bài viết',
        );
      }
    }

    await (this.prisma[this.model(type)] as any).delete({ where: { id } });

    await this.audit.record({
      actorUserId: actor.userId,
      familyTreeId: ftId,
      action: `${type.toUpperCase()}.DELETE`,
      entityType: type === 'events' ? 'Event' : 'NewsItem',
      entityId: id,
      beforeData: { title: row.title },
      ip,
    });

    return { message: 'Đã xóa' };
  }

  /** Đăng tin — chỉ ADMIN/OWNER gọi qua controller */
  async publish(
    ftId: string,
    type: ContentType,
    id: string,
    actor: { userId: string },
    ip: string | null,
  ) {
    if (type !== 'news')
      throw new ForbiddenException('Chỉ bài viết có trạng thái xuất bản');
    const row = await (this.prisma.newsItem as any).findFirst({
      where: { id, familyTreeId: ftId },
    });
    if (!row) throw new NotFoundException('Bài viết không tồn tại');
    const updated = await (this.prisma.newsItem as any).update({
      where: { id },
      data: { published: true, publishedAt: new Date() },
    });
    await this.audit.record({
      actorUserId: actor.userId,
      familyTreeId: ftId,
      action: 'NEWS.PUBLISH',
      entityType: 'NewsItem',
      entityId: id,
      ip,
    });
    void updated;
    return { message: 'Đã xuất bản bài viết' };
  }

  /** Like / Reaction toggle */
  async toggleLike(
    ftId: string,
    newsId: string,
    userId: string,
    reactionType = 'LIKE',
  ) {
    const post = await this.prisma.newsItem.findFirst({
      where: { id: newsId, familyTreeId: ftId },
      select: { id: true },
    });
    if (!post) {
      throw new NotFoundException('Bài viết không tồn tại trong gia phả này');
    }

    const existing = await this.prisma.newsLike.findUnique({
      where: {
        newsItemId_userId: {
          newsItemId: newsId,
          userId,
        },
      },
    });

    const validReaction = [
      'LIKE',
      'HEART',
      'CARE',
      'HAHA',
      'WOW',
      'SAD',
      'ANGRY',
    ].includes(reactionType)
      ? reactionType
      : 'LIKE';

    let currentLiked = false;
    let currentReaction: string | null = null;

    if (existing) {
      if (existing.type === validReaction) {
        // Nhấn lại cùng một cảm xúc -> Bỏ cảm xúc (Unlike)
        try {
          await this.prisma.newsLike.delete({
            where: { id: existing.id },
          });
        } catch (err) {
          // Race condition: đã xóa ở request song song
        }
        currentLiked = false;
        currentReaction = null;
      } else {
        // Đổi sang cảm xúc khác (ví dụ từ LIKE sang HAHA hoặc WOW)
        await this.prisma.newsLike.update({
          where: { id: existing.id },
          data: { type: validReaction },
        });
        currentLiked = true;
        currentReaction = validReaction;
      }
    } else {
      try {
        await this.prisma.newsLike.create({
          data: {
            newsItemId: newsId,
            userId,
            type: validReaction,
          },
        });
        currentLiked = true;
        currentReaction = validReaction;
      } catch (err: any) {
        // P2002: unique constraint race condition
        if (err.code !== 'P2002') throw err;
        currentLiked = true;
        currentReaction = validReaction;
      }
    }

    const allLikes = await this.prisma.newsLike.findMany({
      where: { newsItemId: newsId },
      select: { type: true },
    });

    const reactionCounts: Record<string, number> = {};
    for (const l of allLikes) {
      const t = l.type || 'LIKE';
      reactionCounts[t] = (reactionCounts[t] || 0) + 1;
    }
    const topReactions = Object.keys(reactionCounts).sort(
      (a, b) => reactionCounts[b] - reactionCounts[a],
    );

    return {
      liked: currentLiked,
      reaction: currentReaction,
      likeCount: allLikes.length,
      reactionCounts,
      topReactions,
    };
  }

  /** Danh sách người bày tỏ cảm xúc */
  async listLikes(ftId: string, newsId: string) {
    const post = await this.prisma.newsItem.findFirst({
      where: { id: newsId, familyTreeId: ftId },
      select: { id: true },
    });
    if (!post) {
      throw new NotFoundException('Bài viết không tồn tại trong gia phả này');
    }

    const likes = await this.prisma.newsLike.findMany({
      where: { newsItemId: newsId },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            avatar: true,
            memberships: {
              where: { familyTreeId: ftId },
              select: {
                role: true,
                person: {
                  select: { id: true, generation: true, avatar: true },
                },
              },
            },
          },
        },
      },
    });

    return likes.map((l: any) => {
      const m = l.user?.memberships?.[0];
      const likerAvatar = l.user?.avatar || m?.person?.avatar || null;
      return {
        userId: l.user.id,
        displayName: l.user.fullName || 'Thành viên',
        avatar: likerAvatar,
        role: m?.role || null,
        generation: m?.person?.generation ?? null,
        reaction: l.type || 'LIKE',
        likedAt: l.createdAt,
      };
    });
  }

  /** Thêm bình luận hoặc trả lời bình luận */
  async addComment(
    ftId: string,
    newsId: string,
    userId: string,
    content: string,
    parentId?: string,
  ) {
    const post = await this.prisma.newsItem.findFirst({
      where: { id: newsId, familyTreeId: ftId },
      select: { id: true },
    });
    if (!post) {
      throw new NotFoundException('Bài viết không tồn tại trong gia phả này');
    }

    const trimmed = (content || '').trim();
    if (!trimmed) {
      throw new BadRequestException('Nội dung bình luận không được để trống');
    }
    if (trimmed.length > 2000) {
      throw new BadRequestException('Nội dung bình luận tối đa 2000 ký tự');
    }

    let actualParentId: string | null = null;
    if (parentId) {
      const parentComment = await this.prisma.newsComment.findFirst({
        where: { id: parentId, newsItemId: newsId },
        select: { id: true, parentId: true },
      });
      if (!parentComment) {
        throw new NotFoundException(
          'Bình luận gốc không tồn tại hoặc không thuộc bài viết này',
        );
      }
      // Thread 1 cấp: gom các reply vào comment gốc
      actualParentId = parentComment.parentId || parentComment.id;
    }

    const comment = await this.prisma.newsComment.create({
      data: {
        newsItemId: newsId,
        userId,
        content: trimmed,
        parentId: actualParentId,
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            avatar: true,
            memberships: {
              where: { familyTreeId: ftId },
              select: {
                role: true,
                personId: true,
                person: {
                  select: { id: true, generation: true, avatar: true },
                },
              },
            },
          },
        },
      },
    });

    const m = comment.user?.memberships?.[0];
    const commenterAvatar =
      comment.user?.avatar || m?.person?.avatar || null;

    return {
      id: comment.id,
      newsItemId: comment.newsItemId,
      parentId: comment.parentId,
      content: comment.content,
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
      replies: [],
      author: {
        userId: comment.user.id,
        displayName: comment.user.fullName || 'Thành viên',
        avatar: commenterAvatar,
        role: m?.role || null,
        personId: m?.personId || null,
        generation: m?.person?.generation ?? null,
      },
    };
  }


  /** Xóa bình luận */
  async removeComment(
    ftId: string,
    newsId: string,
    commentId: string,
    actorId: string,
    userRole?: string,
  ) {
    const post = await this.prisma.newsItem.findFirst({
      where: { id: newsId, familyTreeId: ftId },
      select: { id: true },
    });
    if (!post) {
      throw new NotFoundException('Bài viết không tồn tại trong gia phả này');
    }

    const comment = await this.prisma.newsComment.findFirst({
      where: { id: commentId, newsItemId: newsId },
    });
    if (!comment) {
      throw new NotFoundException('Bình luận không tồn tại');
    }

    const canDelete =
      comment.userId === actorId || ['ADMIN', 'OWNER'].includes(userRole || '');
    if (!canDelete) {
      throw new ForbiddenException('Bạn không có quyền xóa bình luận này');
    }

    await this.prisma.newsComment.delete({ where: { id: commentId } });
    return { message: 'Đã xóa bình luận' };
  }
}

