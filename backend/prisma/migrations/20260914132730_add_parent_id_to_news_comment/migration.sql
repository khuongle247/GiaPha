-- AlterTable
ALTER TABLE "news_comments" ADD COLUMN     "parentId" TEXT;

-- CreateIndex
CREATE INDEX "news_comments_parentId_idx" ON "news_comments"("parentId");

-- AddForeignKey
ALTER TABLE "news_comments" ADD CONSTRAINT "news_comments_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "news_comments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
