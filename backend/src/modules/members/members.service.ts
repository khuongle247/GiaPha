import { Injectable, BadRequestException, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Member, Gender } from '@prisma/client';

@Injectable()
export class MembersService implements OnModuleInit {
  constructor(private prisma: PrismaService) {}

  async onModuleInit() {
    await this.repairDatabaseIntegrity();
  }

  async findAll() {
    return this.prisma.member.findMany({
      include: {
        parent: true,
        children: true,
        user: true,
      },
    });
  }

  async findById(id: string): Promise<Member | null> {
    return this.prisma.member.findUnique({
      where: { id },
      include: {
        parent: true,
        children: true,
        user: true,
      },
    });
  }

  // Recursive check for circular ancestry loop
  async isAncestor(memberId: string, potentialAncestorId: string): Promise<boolean> {
    let currentId: string | null = potentialAncestorId;
    while (currentId) {
      if (currentId === memberId) {
        return true;
      }
      const parentRecord: { parentId: string | null } | null = await this.prisma.member.findUnique({
        where: { id: currentId },
        select: { parentId: true },
      });
      currentId = parentRecord?.parentId || null;
    }
    return false;
  }

  // Scan and repair circular loops, self-parents and generation mismatches at startup (Self-Healing)
  async repairDatabaseIntegrity() {
    const members = await this.prisma.member.findMany();
    
    for (const member of members) {
      // 1. Repair self-parent relation
      if (member.parentId === member.id) {
        console.warn(`[REPAIR] Member ${member.id} has self-parent relation. Clearing parentId.`);
        await this.prisma.member.update({
          where: { id: member.id },
          data: { parentId: null, generation: 1 },
        });
        member.parentId = null;
        member.generation = 1;
      }
      
      // 2. Repair circular loops
      if (member.parentId) {
        const isLoop = await this.isAncestor(member.id, member.parentId);
        if (isLoop) {
          console.warn(`[REPAIR] Member ${member.id} has circular ancestor loop. Clearing parentId.`);
          await this.prisma.member.update({
            where: { id: member.id },
            data: { parentId: null, generation: 1 },
          });
          member.parentId = null;
          member.generation = 1;
        }
      }
    }
    
    // 3. Repair generation mismatches
    let repairedCount = 0;
    for (const member of members) {
      if (member.parentId) {
        const parent = await this.prisma.member.findUnique({
          where: { id: member.parentId },
        });
        if (parent) {
          const correctGen = (parent.generation || 1) + 1;
          if (member.generation !== correctGen) {
            await this.prisma.member.update({
              where: { id: member.id },
              data: { generation: correctGen },
            });
            repairedCount++;
          }
        }
      } else {
        if (member.generation !== 1) {
          await this.prisma.member.update({
            where: { id: member.id },
            data: { generation: 1 },
          });
          repairedCount++;
        }
      }
    }
    if (repairedCount > 0) {
      console.log(`[REPAIR] Completed repairing ${repairedCount} generation mismatches.`);
    }
  }

  // Recursive updates of generation numbers down the tree supporting transaction client passing
  async updateDescendantGenerations(memberId: string, parentGeneration: number, txClient?: any) {
    const prisma = txClient || this.prisma;
    const children = await prisma.member.findMany({
      where: { parentId: memberId },
    });
    for (const child of children) {
      const nextGen = parentGeneration + 1;
      await prisma.member.update({
        where: { id: child.id },
        data: { generation: nextGen },
      });
      await this.updateDescendantGenerations(child.id, nextGen, prisma);
    }
  }

  async create(data: {
    firstName: string;
    lastName: string;
    birthDate?: Date;
    deathDate?: Date;
    gender?: Gender;
    bio?: string;
    avatar?: string;
    generation?: number;
    parentId?: string;
  }): Promise<Member> {
    let calculatedGen = 1;

    if (data.parentId) {
      const parent = await this.prisma.member.findUnique({
        where: { id: data.parentId },
      });
      if (!parent) {
        throw new BadRequestException('Không tìm thấy thông tin cha/mẹ được liên kết');
      }
      calculatedGen = (parent.generation || 1) + 1;
    }

    return this.prisma.member.create({
      data: {
        ...data,
        generation: calculatedGen,
      },
      include: {
        parent: true,
        children: true,
        user: true,
      },
    });
  }

  async update(id: string, data: Partial<Member>): Promise<Member> {
    const currentMember = await this.prisma.member.findUnique({
      where: { id },
    });
    if (!currentMember) {
      throw new BadRequestException('Không tìm thấy thành viên cần cập nhật');
    }

    let calculatedGen = data.generation;

    // Parent change validation
    if (data.parentId !== undefined) {
      if (data.parentId === null) {
        calculatedGen = 1;
      } else {
        if (data.parentId === id) {
          throw new BadRequestException('Một thành viên không thể tự làm cha/mẹ của chính mình');
        }
        
        const isLoop = await this.isAncestor(id, data.parentId);
        if (isLoop) {
          throw new BadRequestException('Phát hiện tham chiếu vòng tròn: Thành viên không thể làm con của hậu duệ chính mình');
        }

        const parent = await this.prisma.member.findUnique({
          where: { id: data.parentId },
        });
        if (!parent) {
          throw new BadRequestException('Không tìm thấy thông tin cha/mẹ được liên kết');
        }
        calculatedGen = (parent.generation || 1) + 1;
      }
    }

    // Wrap write operation and recursive descendants calculation in an atomic transaction
    return this.prisma.$transaction(async (tx) => {
      const updatedMember = await tx.member.update({
        where: { id },
        data: {
          ...data,
          generation: calculatedGen,
        },
        include: {
          parent: true,
          children: true,
          user: true,
        },
      });

      // If parent and generation changed, recursively update children in the transaction context
      if (calculatedGen !== undefined && calculatedGen !== null && calculatedGen !== currentMember.generation) {
        await this.updateDescendantGenerations(id, calculatedGen as number, tx);
      }

      return updatedMember;
    });
  }

  async remove(id: string): Promise<Member> {
    const childCount = await this.prisma.member.count({
      where: { parentId: id },
    });
    
    if (childCount > 0) {
      throw new BadRequestException('Không thể xóa thành viên đang có con cháu liên kết. Hãy xóa hoặc gán lại cha mẹ cho con cháu của họ trước.');
    }

    return this.prisma.member.delete({
      where: { id },
      include: {
        parent: true,
        children: true,
        user: true,
      },
    });
  }

  async getFamilyTree() {
    return this.prisma.member.findMany({
      where: { parentId: null },
      include: {
        children: {
          include: {
            children: true,
          },
        },
        user: true,
      },
    });
  }
}