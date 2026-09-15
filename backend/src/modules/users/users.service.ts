import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { User } from '@prisma/client';

export const MEMBERSHIP_SELECT = {
  id: true,
  role: true,
  status: true,
  personId: true,
  person: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      generation: true,
    },
  },
  familyTree: {
    select: {
      id: true,
      name: true,
      slug: true,
      surname: true,
      description: true,
      coverImage: true,
      privacy: true,
    },
  },
};

export const SAFE_USER_SELECT = {
  id: true,
  email: true,
  fullName: true,
  avatar: true,
  role: true,
  createdAt: true,
};

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: SAFE_USER_SELECT,
    });
  }

  async findByIdSafe(id: string) {
    return this.findById(id);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async getMe(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatar: true,
        role: true,
        createdAt: true,
        memberships: {
          where: { status: 'ACTIVE' },
          select: MEMBERSHIP_SELECT,
          orderBy: { joinedAt: 'asc' },
        },
      },
    });
  }

  async update(id: string, data: Partial<User>): Promise<User> {
    return this.prisma.user.update({ where: { id }, data });
  }

  async updateProfile(userId: string, dto: {
    fullName?: string;
    avatar?: string;
    bio?: string;
    occupation?: string;
    currentResidence?: string;
    phone?: string;
    familyTreeId?: string;
  }) {
    const updateData: { fullName?: string; avatar?: string } = {};
    if (dto.fullName !== undefined) updateData.fullName = dto.fullName.trim();
    if (dto.avatar !== undefined) updateData.avatar = dto.avatar;

    if (Object.keys(updateData).length > 0) {
      await this.prisma.user.update({
        where: { id: userId },
        data: updateData,
      });
    }

    if (dto.familyTreeId) {
      const membership = await this.prisma.familyTreeMember.findUnique({
        where: {
          familyTreeId_userId: {
            familyTreeId: dto.familyTreeId,
            userId,
          },
        },
        include: { person: true },
      });

      if (membership?.personId) {
        const personUpdate: { avatar?: string | null; bio?: string | null } = {};
        if (dto.avatar !== undefined) {
          personUpdate.avatar = dto.avatar;
        }

        const bioLines: string[] = [];
        if (dto.occupation?.trim()) bioLines.push(`Nghề nghiệp: ${dto.occupation.trim()}`);
        if (dto.currentResidence?.trim()) bioLines.push(`Nơi ở: ${dto.currentResidence.trim()}`);
        if (dto.phone?.trim()) bioLines.push(`Điện thoại: ${dto.phone.trim()}`);
        if (dto.bio?.trim()) bioLines.push(dto.bio.trim());

        if (bioLines.length > 0 || dto.bio !== undefined) {
          personUpdate.bio = bioLines.join('\n') || null;
        }

        if (Object.keys(personUpdate).length > 0) {
          await this.prisma.person.update({
            where: { id: membership.personId },
            data: personUpdate,
          });
        }
      }
    }

    return this.getMe(userId);
  }

  /** Dành cho SUPER_ADMIN: danh sách tài khoản không lộ mật khẩu */
  async findAllSafe() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        createdAt: true,
        _count: { select: { memberships: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}