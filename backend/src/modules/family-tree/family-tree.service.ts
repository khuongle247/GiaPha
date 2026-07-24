import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class FamilyTreeService {
  constructor(private prisma: PrismaService) {}

  async getFullTree() {
    const members = await this.prisma.member.findMany({
      include: {
        parent: true,
        children: true,
        user: true,
      },
    });

    // Build tree structure
    const memberMap = new Map();
    const roots: any[] = [];

    // First pass: create map
    members.forEach((member) => {
      memberMap.set(member.id, { ...member, children: [] });
    });

    // Second pass: build tree
    members.forEach((member) => {
      const node = memberMap.get(member.id);
      if (member.parentId && memberMap.has(member.parentId)) {
        const parent = memberMap.get(member.parentId);
        parent.children.push(node);
      } else {
        roots.push(node);
      }
    });

    return roots;
  }

  async getAncestors(memberId: string) {
    const ancestors: any[] = [];
    let current: any = await this.prisma.member.findUnique({
      where: { id: memberId },
      include: { parent: true },
    });

    while (current?.parent) {
      ancestors.push(current.parent);
      current = current.parent;
    }

    return ancestors;
  }

  async getDescendants(memberId: string) {
    const descendants: any[] = [];
    
    const findChildren = async (parentId: string) => {
      const children = await this.prisma.member.findMany({
        where: { parentId },
        include: { children: true },
      });

      for (const child of children) {
        descendants.push(child);
        await findChildren(child.id);
      }
    };

    await findChildren(memberId);
    return descendants;
  }
}