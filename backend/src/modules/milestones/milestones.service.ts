import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateMilestoneDto } from './dto/create-milestone.dto';
import { UpdateMilestoneDto } from './dto/update-milestone.dto';

@Injectable()
export class MilestonesService implements OnModuleInit {
  constructor(private prisma: PrismaService) {}

  async onModuleInit() {
    // Auto-seed default milestones if none exist
    const count = await this.prisma.milestone.count();
    if (count === 0) {
      const defaultMilestones = [
        { date: new Date('1920-01-01'), event: 'Thủy tổ khai sinh dòng họ tại làng Việt Khê', icon: 'Star' },
        { date: new Date('1945-01-01'), event: 'Thế hệ thứ 2 phát triển, lập nghiệp mở rộng gia tộc', icon: 'Heart' },
        { date: new Date('1975-01-01'), event: 'Thế hệ thứ 3 - Thời kỳ hội nhập, định cư nhiều tỉnh miền Tây', icon: 'Star' },
        { date: new Date('2000-01-01'), event: 'Thế hệ thứ 4 - Kết nối tri thức và toàn cầu hóa', icon: 'Heart' },
        { date: new Date('2026-01-01'), event: 'Số hóa gia phả dòng tộc - Kết nối cội nguồn muôn đời', icon: 'Star' },
      ];
      for (const m of defaultMilestones) {
        await this.prisma.milestone.create({ data: m });
      }
      console.log('Seeded 5 default historical milestones successfully.');
    }
  }

  async findAll() {
    return this.prisma.milestone.findMany({
      orderBy: {
        date: 'asc',
      },
    });
  }

  async findOne(id: string) {
    return this.prisma.milestone.findUnique({
      where: { id },
    });
  }

  async create(data: CreateMilestoneDto) {
    return this.prisma.milestone.create({
      data,
    });
  }

  async update(id: string, data: UpdateMilestoneDto) {
    return this.prisma.milestone.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    return this.prisma.milestone.delete({
      where: { id },
    });
  }
}
