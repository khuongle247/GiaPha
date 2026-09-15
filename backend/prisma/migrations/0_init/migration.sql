-- CreateEnum
CREATE TYPE "PlatformRole" AS ENUM ('USER', 'SUPER_ADMIN');

-- CreateEnum
CREATE TYPE "FtRole" AS ENUM ('OWNER', 'ADMIN', 'EDITOR', 'VIEWER');

-- CreateEnum
CREATE TYPE "Privacy" AS ENUM ('PRIVATE', 'FAMILY_ONLY', 'PUBLIC');

-- CreateEnum
CREATE TYPE "RelType" AS ENUM ('PARENT_CHILD', 'SPOUSE');

-- CreateEnum
CREATE TYPE "ParentKind" AS ENUM ('BIOLOGICAL', 'ADOPTIVE', 'STEP');

-- CreateEnum
CREATE TYPE "SpouseStatus" AS ENUM ('MARRIED', 'DIVORCED', 'WIDOWED');

-- CreateEnum
CREATE TYPE "InviteStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ClaimStatus" AS ENUM ('UNCLAIMED', 'INVITED', 'CLAIMED');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER');

-- CreateTable
CREATE TABLE "family_trees" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "surname" TEXT,
    "description" TEXT,
    "coverImage" TEXT,
    "privacy" "Privacy" NOT NULL DEFAULT 'PRIVATE',
    "settings" JSONB NOT NULL DEFAULT '{}',
    "creatorId" TEXT NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "family_trees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "family_tree_members" (
    "id" TEXT NOT NULL,
    "familyTreeId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "FtRole" NOT NULL DEFAULT 'VIEWER',
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "personId" TEXT,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "family_tree_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "persons" (
    "id" TEXT NOT NULL,
    "familyTreeId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT,
    "gender" "Gender",
    "birthDate" TIMESTAMP(3),
    "deathDate" TIMESTAMP(3),
    "bio" TEXT,
    "avatar" TEXT,
    "generation" INTEGER NOT NULL DEFAULT 1,
    "accountStatus" "ClaimStatus" NOT NULL DEFAULT 'UNCLAIMED',
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "persons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "relationships" (
    "id" TEXT NOT NULL,
    "familyTreeId" TEXT NOT NULL,
    "type" "RelType" NOT NULL,
    "parentKind" "ParentKind",
    "parentId" TEXT,
    "childId" TEXT,
    "partnerAId" TEXT,
    "partnerBId" TEXT,
    "spouseStatus" "SpouseStatus" NOT NULL DEFAULT 'MARRIED',
    "marriedDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "relationships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invitations" (
    "id" TEXT NOT NULL,
    "familyTreeId" TEXT NOT NULL,
    "inviterUserId" TEXT NOT NULL,
    "targetEmail" TEXT,
    "token" TEXT NOT NULL,
    "role" "FtRole" NOT NULL DEFAULT 'VIEWER',
    "personId" TEXT,
    "status" "InviteStatus" NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3),
    "respondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invitations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actorUserId" TEXT,
    "familyTreeId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "beforeData" JSONB,
    "afterData" JSONB,
    "ip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "events" (
    "id" TEXT NOT NULL,
    "familyTreeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "eventType" TEXT NOT NULL DEFAULT 'OTHER',
    "customType" TEXT,
    "eventDate" TIMESTAMP(3) NOT NULL,
    "location" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "milestones" (
    "id" TEXT NOT NULL,
    "familyTreeId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "event" TEXT NOT NULL,
    "icon" TEXT NOT NULL DEFAULT 'Star',
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "milestones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "news_items" (
    "id" TEXT NOT NULL,
    "familyTreeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "coverImage" TEXT,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "authorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "news_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "fullName" TEXT,
    "avatar" TEXT,
    "role" "PlatformRole" NOT NULL DEFAULT 'USER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "family_trees_slug_key" ON "family_trees"("slug");

-- CreateIndex
CREATE INDEX "family_trees_creatorId_idx" ON "family_trees"("creatorId");

-- CreateIndex
CREATE INDEX "family_trees_privacy_idx" ON "family_trees"("privacy");

-- CreateIndex
CREATE UNIQUE INDEX "family_tree_members_personId_key" ON "family_tree_members"("personId");

-- CreateIndex
CREATE INDEX "family_tree_members_userId_idx" ON "family_tree_members"("userId");

-- CreateIndex
CREATE INDEX "family_tree_members_familyTreeId_idx" ON "family_tree_members"("familyTreeId");

-- CreateIndex
CREATE UNIQUE INDEX "family_tree_members_familyTreeId_userId_key" ON "family_tree_members"("familyTreeId", "userId");

-- CreateIndex
CREATE INDEX "persons_familyTreeId_idx" ON "persons"("familyTreeId");

-- CreateIndex
CREATE INDEX "persons_familyTreeId_lastName_firstName_idx" ON "persons"("familyTreeId", "lastName", "firstName");

-- CreateIndex
CREATE INDEX "relationships_familyTreeId_idx" ON "relationships"("familyTreeId");

-- CreateIndex
CREATE INDEX "relationships_childId_idx" ON "relationships"("childId");

-- CreateIndex
CREATE INDEX "relationships_parentId_idx" ON "relationships"("parentId");

-- CreateIndex
CREATE INDEX "relationships_partnerAId_idx" ON "relationships"("partnerAId");

-- CreateIndex
CREATE INDEX "relationships_partnerBId_idx" ON "relationships"("partnerBId");

-- CreateIndex
CREATE UNIQUE INDEX "relationships_type_childId_parentId_parentKind_key" ON "relationships"("type", "childId", "parentId", "parentKind");

-- CreateIndex
CREATE UNIQUE INDEX "invitations_token_key" ON "invitations"("token");

-- CreateIndex
CREATE INDEX "invitations_targetEmail_idx" ON "invitations"("targetEmail");

-- CreateIndex
CREATE INDEX "invitations_familyTreeId_status_idx" ON "invitations"("familyTreeId", "status");

-- CreateIndex
CREATE INDEX "audit_logs_familyTreeId_createdAt_idx" ON "audit_logs"("familyTreeId", "createdAt");

-- CreateIndex
CREATE INDEX "audit_logs_entityType_entityId_idx" ON "audit_logs"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "events_familyTreeId_idx" ON "events"("familyTreeId");

-- CreateIndex
CREATE INDEX "milestones_familyTreeId_date_idx" ON "milestones"("familyTreeId", "date");

-- CreateIndex
CREATE INDEX "news_items_familyTreeId_idx" ON "news_items"("familyTreeId");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- AddForeignKey
ALTER TABLE "family_trees" ADD CONSTRAINT "family_trees_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "family_tree_members" ADD CONSTRAINT "family_tree_members_familyTreeId_fkey" FOREIGN KEY ("familyTreeId") REFERENCES "family_trees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "family_tree_members" ADD CONSTRAINT "family_tree_members_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "family_tree_members" ADD CONSTRAINT "family_tree_members_personId_fkey" FOREIGN KEY ("personId") REFERENCES "persons"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "persons" ADD CONSTRAINT "persons_familyTreeId_fkey" FOREIGN KEY ("familyTreeId") REFERENCES "family_trees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relationships" ADD CONSTRAINT "relationships_childId_fkey" FOREIGN KEY ("childId") REFERENCES "persons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relationships" ADD CONSTRAINT "relationships_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "persons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relationships" ADD CONSTRAINT "relationships_partnerAId_fkey" FOREIGN KEY ("partnerAId") REFERENCES "persons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relationships" ADD CONSTRAINT "relationships_partnerBId_fkey" FOREIGN KEY ("partnerBId") REFERENCES "persons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relationships" ADD CONSTRAINT "relationships_familyTreeId_fkey" FOREIGN KEY ("familyTreeId") REFERENCES "family_trees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_familyTreeId_fkey" FOREIGN KEY ("familyTreeId") REFERENCES "family_trees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_personId_fkey" FOREIGN KEY ("personId") REFERENCES "persons"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_familyTreeId_fkey" FOREIGN KEY ("familyTreeId") REFERENCES "family_trees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_familyTreeId_fkey" FOREIGN KEY ("familyTreeId") REFERENCES "family_trees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "milestones" ADD CONSTRAINT "milestones_familyTreeId_fkey" FOREIGN KEY ("familyTreeId") REFERENCES "family_trees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "news_items" ADD CONSTRAINT "news_items_familyTreeId_fkey" FOREIGN KEY ("familyTreeId") REFERENCES "family_trees"("id") ON DELETE CASCADE ON UPDATE CASCADE;
