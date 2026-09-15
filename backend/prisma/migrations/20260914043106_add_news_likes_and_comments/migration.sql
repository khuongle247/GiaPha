-- CreateTable
CREATE TABLE "news_likes" (
    "id" TEXT NOT NULL,
    "newsItemId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "news_likes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "news_comments" (
    "id" TEXT NOT NULL,
    "newsItemId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "news_comments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "news_likes_newsItemId_idx" ON "news_likes"("newsItemId");

-- CreateIndex
CREATE INDEX "news_likes_userId_idx" ON "news_likes"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "news_likes_newsItemId_userId_key" ON "news_likes"("newsItemId", "userId");

-- CreateIndex
CREATE INDEX "news_comments_newsItemId_createdAt_idx" ON "news_comments"("newsItemId", "createdAt");

-- CreateIndex
CREATE INDEX "news_comments_userId_idx" ON "news_comments"("userId");

-- CreateIndex
CREATE INDEX "news_items_authorId_idx" ON "news_items"("authorId");

-- AddForeignKey
ALTER TABLE "news_items" ADD CONSTRAINT "news_items_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "news_likes" ADD CONSTRAINT "news_likes_newsItemId_fkey" FOREIGN KEY ("newsItemId") REFERENCES "news_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "news_likes" ADD CONSTRAINT "news_likes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "news_comments" ADD CONSTRAINT "news_comments_newsItemId_fkey" FOREIGN KEY ("newsItemId") REFERENCES "news_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "news_comments" ADD CONSTRAINT "news_comments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
