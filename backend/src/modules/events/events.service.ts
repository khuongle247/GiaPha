import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Event, EventType } from '@prisma/client';

@Injectable()
export class EventsService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.event.findMany({
      orderBy: { eventDate: 'asc' },
    });
  }

  async findById(id: string): Promise<Event | null> {
    return this.prisma.event.findUnique({
      where: { id },
    });
  }

  async create(data: {
    title: string;
    description?: string;
    eventType: EventType;
    customType?: string;
    eventDate: Date;
    location?: string;
    createdBy: string;
  }): Promise<Event> {
    return this.prisma.event.create({
      data,
    });
  }

  async update(id: string, data: Partial<Event>): Promise<Event> {
    return this.prisma.event.update({
      where: { id },
      data,
    });
  }

  async remove(id: string): Promise<Event> {
    return this.prisma.event.delete({
      where: { id },
    });
  }
}