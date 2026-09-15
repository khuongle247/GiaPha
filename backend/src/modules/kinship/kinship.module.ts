import { Module } from '@nestjs/common';
import { KinshipController } from './kinship.controller';
import { KinshipService } from './kinship.service';
import { RelationshipPathFinder } from './graph/relationship-path-finder';
import { KinshipRuleEngine } from './rules/kinship-rule.engine';

@Module({
  controllers: [KinshipController],
  providers: [
    RelationshipPathFinder,
    KinshipRuleEngine,
    KinshipService,
  ],
  exports: [KinshipService],
})
export class KinshipModule {}
