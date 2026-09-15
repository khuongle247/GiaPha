import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { PrismaModule } from './prisma/prisma.module';
import { AuditModule } from './common/audit/audit.module';
import { FamilyTreesModule } from './modules/family-trees/family-trees.module';
import { PersonsModule } from './modules/persons/persons.module';
import { RelationshipsModule } from './modules/relationships/relationships.module';
import { MembershipsModule } from './modules/memberships/memberships.module';
import { InvitationsModule } from './modules/invitations/invitations.module';
import { ContentModule } from './modules/content/content.module';
import { MilestonesModule } from './modules/milestones/milestones.module';
import { ClaimRequestsModule } from './modules/claim-requests/claim-requests.module';
import { KinshipModule } from './modules/kinship/kinship.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    PrismaModule,
    AuditModule,
    AuthModule,
    UsersModule,
    FamilyTreesModule,
    PersonsModule,
    RelationshipsModule,
    MembershipsModule,
    InvitationsModule,
    ContentModule,
    MilestonesModule,
    ClaimRequestsModule,
    KinshipModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}