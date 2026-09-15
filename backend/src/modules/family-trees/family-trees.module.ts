import { Module } from '@nestjs/common';
import { FamilyTreesController } from './family-trees.controller';
import { FamilyTreesService } from './family-trees.service';

@Module({
  controllers: [FamilyTreesController],
  providers: [FamilyTreesService],
})
export class FamilyTreesModule {}