-- CreateEnum
CREATE TYPE "ClaimRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');

-- AlterTable
ALTER TABLE "persons" ADD COLUMN     "birthOrder" INTEGER;

-- CreateTable
CREATE TABLE "claim_requests" (
    "id" TEXT NOT NULL,
    "familyTreeId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "personId" TEXT NOT NULL,
    "status" "ClaimRequestStatus" NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "claim_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "claim_requests_familyTreeId_status_idx" ON "claim_requests"("familyTreeId", "status");

-- CreateIndex
CREATE INDEX "claim_requests_userId_idx" ON "claim_requests"("userId");

-- CreateIndex
CREATE INDEX "claim_requests_personId_idx" ON "claim_requests"("personId");

-- AddForeignKey
ALTER TABLE "claim_requests" ADD CONSTRAINT "claim_requests_familyTreeId_fkey" FOREIGN KEY ("familyTreeId") REFERENCES "family_trees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claim_requests" ADD CONSTRAINT "claim_requests_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claim_requests" ADD CONSTRAINT "claim_requests_personId_fkey" FOREIGN KEY ("personId") REFERENCES "persons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Invariant 2: Một Person chỉ có tối đa 1 ClaimRequest PENDING trên toàn bộ hệ thống
CREATE UNIQUE INDEX "unique_pending_claim_per_person" ON "claim_requests"("personId") WHERE "status" = 'PENDING';

-- Invariant 2: Một User trong cùng 1 FamilyTree chỉ có tối đa 1 ClaimRequest PENDING
CREATE UNIQUE INDEX "unique_pending_claim_per_user_tree" ON "claim_requests"("userId", "familyTreeId") WHERE "status" = 'PENDING';

