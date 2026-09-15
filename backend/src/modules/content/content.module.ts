import { Module } from '@nestjs/common';
import { EventsController, NewsController } from './content.controller';
import { ContentService } from './content.service';

@Module({
  controllers: [EventsController, NewsController],
  providers: [ContentService],
})
export class ContentModule {}