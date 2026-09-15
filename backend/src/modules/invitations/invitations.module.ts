import { Module } from '@nestjs/common';
import {
  AdminInvitationsController,
  GroupInviteController,
  PublicInvitationsController,
} from './invitations.controller';
import { InvitationsService } from './invitations.service';

@Module({
  controllers: [
    AdminInvitationsController,
    GroupInviteController,
    PublicInvitationsController,
  ],
  providers: [InvitationsService],
})
export class InvitationsModule {}