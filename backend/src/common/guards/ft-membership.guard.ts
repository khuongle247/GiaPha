import { CanActivate, ExecutionContext, Injectable, SetMetadata, UnauthorizedException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { PrismaService } from '../../prisma/prisma.service';
import { FT_ROLES_KEY } from '../decorators/ft-roles.decorator';

export const IS_PUBLIC_KEY = 'isPublicRoute';

// Re-export để các controller import gọn từ một nơi
export { FtRoles } from '../decorators/ft-roles.decorator';

/** Cho phép truy cập không cần đăng nhập (dùng kèm @Public()) */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** JwtGuard "mềm": gắn user nếu có token hợp lệ, không chặn nếu thiếu */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest(err: any, user: any) {
    return user || null;
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Chốt sổ tenant-isolation: mọi route genealogy bắt buộc đi qua guard này.
 * - Resolve :ftId từ URL
 * - Lấy membership ACTIVE của user hiện tại
 * - Cho phép đọc ẩn danh khi cây ở chế độ PUBLIC (chỉ GET)
 */
@Injectable()
export class FtMembershipGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    // Route đánh dấu @Public() thì bỏ qua hoàn toàn
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const ftId: string | undefined = request.params?.ftId
      ? String(request.params.ftId)
      : request.body?.familyTreeId
        ? String(request.body.familyTreeId)
        : undefined;
    if (!ftId || !UUID_RE.test(String(ftId))) {
      throw new NotFoundException('Không xác định được gia phả');
    }

    const tree = await this.prisma.familyTree.findFirst({
      where: { id: String(ftId), deletedAt: null },
      select: { id: true, privacy: true },
    });
    if (!tree) throw new NotFoundException('Gia phả không tồn tại');

    const user = request.user ?? null;
    const method = String(request.method || 'GET').toUpperCase();
    const isRead = method === 'GET' || method === 'HEAD';

    let membership = null;
    if (user?.id) {
      membership = await this.prisma.familyTreeMember.findUnique({
        where: {
          familyTreeId_userId: {
            familyTreeId: tree.id,
            userId: user.id,
          },
        },
        include: { user: { select: { id: true, email: true, role: true } } },
      });
    }

    const requiredRoles = this.reflector.getAllAndMerge<string[]>(FT_ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (membership && membership.status === 'ACTIVE') {
      // Kiểm tra vai trò yêu cầu (nếu route có khai báo @FtRoles)
      if (
        requiredRoles.length > 0 &&
        !requiredRoles.includes(membership.role as string)
      ) {
        throw new ForbiddenException(
          `Vai trò của bạn (${membership.role}) không đủ để thực hiện hành động này`,
        );
      }
      request.ftContext = { ftId: tree.id, tree, membership, role: membership.role };
      return true;
    }

    // Không phải thành viên: chỉ cho phép ĐỌC trên cây PUBLIC và không đòi role riêng
    if (isRead && tree.privacy === 'PUBLIC' && requiredRoles.length === 0) {
      request.ftContext = {
        ftId: tree.id,
        tree,
        membership: null,
        role: 'PUBLIC_READ',
      };
      return true;
    }

    if (membership && membership.status !== 'ACTIVE') {
      throw new ForbiddenException('Bạn đã rời khỏi gia phả này');
    }

    if (!user) throw new UnauthorizedException('Vui lòng đăng nhập để tiếp tục');
    throw new ForbiddenException('Bạn không có quyền truy cập gia phả này');
  }
}

/** Helper kiểm tra role yêu cầu trong guard cấp cao hơn nếu cần */
export function requiredFtRoles(reflector: Reflector, ctx: ExecutionContext): string[] {
  return reflector.getAllAndMerge<string[]>('ft_roles', [ctx.getHandler(), ctx.getClass()]);
}