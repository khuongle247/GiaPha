import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { News } from '@prisma/client';

@Injectable()
export class NewsService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.news.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPublished() {
    return this.prisma.news.findMany({
      where: { published: true },
      orderBy: { publishedAt: 'desc' },
    });
  }

  async findById(id: string): Promise<News | null> {
    return this.prisma.news.findUnique({
      where: { id },
    });
  }

  async create(data: {
    title: string;
    content: string;
    coverImage?: string;
    published?: boolean;
    publishedAt?: Date;
    authorId: string;
  }): Promise<News> {
    return this.prisma.news.create({
      data,
    });
  }

  async update(id: string, data: Partial<News>): Promise<News> {
    return this.prisma.news.update({
      where: { id },
      data,
    });
  }

  async publish(id: string): Promise<News> {
    return this.prisma.news.update({
      where: { id },
      data: {
        published: true,
        publishedAt: new Date(),
      },
    });
  }

  async remove(id: string): Promise<News> {
    return this.prisma.news.delete({
      where: { id },
    });
  }
}