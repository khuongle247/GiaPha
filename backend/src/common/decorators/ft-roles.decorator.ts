import { SetMetadata } from '@nestjs/common';

export const FT_ROLES_KEY = 'ft_roles';

/**
 * Đặt vai trò tối thiểu yêu cầu trên route trong ngữ cảnh một FamilyTree.
 * Nếu không dùng decorator nào thì chỉ cần là thành viên ACTIVE (bất kỳ role).
 */
export const FtRoles = (...roles: string[]) => SetMetadata(FT_ROLES_KEY, roles);