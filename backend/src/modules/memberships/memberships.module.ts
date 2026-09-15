import { Module } from '@nestjs/common';
import {
  MembershipsController,
  DirectClaimController,
} from './memberships.controller';
import { MembershipsService } from './memberships.service';

@Module({
  controllers: [MembershipsController, DirectClaimController],
  providers: [MembershipsService],
  exports: [MembershipsService],
})
export class MembershipsModule {}