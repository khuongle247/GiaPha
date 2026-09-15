import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { ValidationPipe } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function runPhase5Audit() {
  console.log('===============================================================');
  console.log('🚀 PHASE 5 — FAMILY SOCIAL FEED SECURITY & COMPLIANCE TEST');
  console.log('===============================================================\n');

  // Baseline record count for Zero Data Loss check
  const preCounts = {
    NewsItem: await prisma.newsItem.count(),
    User: await prisma.user.count(),
    Person: await prisma.person.count(),
    FamilyTree: await prisma.familyTree.count(),
    FamilyTreeMember: await prisma.familyTreeMember.count(),
  };
  console.log('📊 Baseline Data Counts:', JSON.stringify(preCounts));

  const app = await NestFactory.create(AppModule, { logger: false });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(4008);
  const BASE = 'http://127.0.0.1:4008';

  const results: Record<string, 'PASS' | 'FAIL'> = {};
  let totalAssertions = 0;
  const assert = (condition: boolean, desc: string) => {
    totalAssertions++;
    if (!condition) {
      console.error(`❌ ASSERTION FAILED: ${desc}`);
      throw new Error(`Assertion failed: ${desc}`);
    }
  };

  try {
    const ts = Date.now();
    const pwdHash = await bcrypt.hash('Password@123', 10);

    // 1. Setup Test Users
    const ownerUser = await prisma.user.create({
      data: { email: `p5-owner-${ts}@test.com`, password: pwdHash, fullName: 'Nguyễn Văn Owner' },
    });
    const adminUser = await prisma.user.create({
      data: { email: `p5-admin-${ts}@test.com`, password: pwdHash, fullName: 'Nguyễn Văn Admin' },
    });
    const editorUser = await prisma.user.create({
      data: { email: `p5-editor-${ts}@test.com`, password: pwdHash, fullName: 'Nguyễn Văn Editor' },
    });
    const viewerUser = await prisma.user.create({
      data: { email: `p5-viewer-${ts}@test.com`, password: pwdHash, fullName: 'Nguyễn Văn Viewer' },
    });
    const viewerLinkedUser = await prisma.user.create({
      data: { email: `p5-viewerlinked-${ts}@test.com`, password: pwdHash, fullName: 'Nguyễn Văn Cháu' },
    });
    const treeBUser = await prisma.user.create({
      data: { email: `p5-treeb-${ts}@test.com`, password: pwdHash, fullName: 'Lê Văn Stranger' },
    });

    // 2. Setup Trees
    const treeA = await prisma.familyTree.create({
      data: {
        name: `Dòng Họ Nguyễn ${ts}`,
        slug: `dong-ho-nguyen-${ts}`,
        privacy: 'PRIVATE',
        creatorId: ownerUser.id,
      },
    });
    const treeB = await prisma.familyTree.create({
      data: {
        name: `Dòng Họ Lê ${ts}`,
        slug: `dong-ho-le-${ts}`,
        privacy: 'PRIVATE',
        creatorId: treeBUser.id,
      },
    });
    const treePublic = await prisma.familyTree.create({
      data: {
        name: `Dòng Họ Công Khai ${ts}`,
        slug: `dong-ho-cong-khai-${ts}`,
        privacy: 'PUBLIC',
        creatorId: ownerUser.id,
      },
    });

    // 3. Setup Person with generation = 3 for viewerLinkedUser
    const personGen3 = await prisma.person.create({
      data: {
        familyTreeId: treeA.id,
        firstName: 'Cháu',
        lastName: 'Nguyễn Văn',
        generation: 3,
        gender: 'MALE',
      },
    });

    // 4. Setup Memberships
    await prisma.familyTreeMember.createMany({
      data: [
        { familyTreeId: treeA.id, userId: ownerUser.id, role: 'OWNER' },
        { familyTreeId: treeA.id, userId: adminUser.id, role: 'ADMIN' },
        { familyTreeId: treeA.id, userId: editorUser.id, role: 'EDITOR' },
        { familyTreeId: treeA.id, userId: viewerUser.id, role: 'VIEWER' },
        { familyTreeId: treeA.id, userId: viewerLinkedUser.id, role: 'VIEWER', personId: personGen3.id },
        { familyTreeId: treeB.id, userId: treeBUser.id, role: 'OWNER' },
      ],
    });

    // Login helper
    const login = async (email: string) => {
      const res = await fetch(`${BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'Password@123' }),
      });
      const data = await res.json();
      return data.access_token as string;
    };

    const tokenOwner = await login(ownerUser.email);
    const tokenAdmin = await login(adminUser.email);
    const tokenEditor = await login(editorUser.email);
    const tokenViewer = await login(viewerUser.email);
    const tokenViewerLinked = await login(viewerLinkedUser.email);
    const tokenTreeB = await login(treeBUser.email);

    // =========================================================================
    // GROUP 1: AUTHENTICATION & PRIVACY ENFORCEMENT
    // =========================================================================
    console.log('\n--- GROUP 1: AUTHENTICATION & FEED PRIVACY ---');
    {
      // 1.1 Anonymous read on private tree -> reject (401 or 403)
      const resAnonPrivate = await fetch(`${BASE}/family-trees/${treeA.id}/news`);
      assert([401, 403].includes(resAnonPrivate.status), '1.1 Anonymous read on private tree must be 401/403');

      // 1.2 Anonymous read on public tree -> success (200)
      const resAnonPublic = await fetch(`${BASE}/family-trees/${treePublic.id}/news`);
      assert(resAnonPublic.status === 200, '1.2 Anonymous read on public tree must be 200');

      // 1.3 Anonymous create post -> reject (401)
      const resAnonPost = await fetch(`${BASE}/family-trees/${treeA.id}/news`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: 'Anonymous hacker post' }),
      });
      assert(resAnonPost.status === 401, '1.3 Anonymous create post must be 401');

      // 1.4 Non-member authenticated user read private tree -> reject (403)
      const resNonMemberRead = await fetch(`${BASE}/family-trees/${treeA.id}/news`, {
        headers: { Authorization: `Bearer ${tokenTreeB}` },
      });
      assert(resNonMemberRead.status === 403, `1.4 Non-member read private tree must be 403, got ${resNonMemberRead.status}`);

      results['G1.Authentication'] = 'PASS';
      console.log('✅ GROUP 1: PASS (Authentication & Privacy Enforcement)');
    }

    // =========================================================================
    // GROUP 2: RBAC — POST CREATION (VIEWER / EDITOR / ADMIN / OWNER)
    // =========================================================================
    console.log('\n--- GROUP 2: RBAC — POST CREATION ---');
    let postViewerId = '';
    let postEditorId = '';
    let postAdminId = '';
    let postOwnerId = '';
    {
      // 2.1 VIEWER create post -> SUCCESS (Phase 5 requirement)
      const resViewer = await fetch(`${BASE}/family-trees/${treeA.id}/news`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenViewer}` },
        body: JSON.stringify({ content: 'Chào cả nhà, con là thành viên mới!' }),
      });
      assert(resViewer.status === 201, `2.1 VIEWER create post must be 201, got ${resViewer.status}`);
      const vPost = await resViewer.json();
      postViewerId = vPost.id;
      assert(vPost.published === true, '2.1 Post should default to published=true');
      assert(vPost.author?.userId === viewerUser.id, '2.1 Author userId must match JWT user');
      assert(vPost.author?.role === 'VIEWER', '2.1 Author role must be VIEWER');
      assert(vPost.author?.generation === null, '2.1 Unlinked member generation must be null');

      // 2.2 EDITOR create post -> SUCCESS
      const resEditor = await fetch(`${BASE}/family-trees/${treeA.id}/news`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenEditor}` },
        body: JSON.stringify({ content: 'Hôm nay ban biên tập cập nhật một số thông tin gia phả.' }),
      });
      assert(resEditor.status === 201, '2.2 EDITOR create post must be 201');
      postEditorId = (await resEditor.json()).id;

      // 2.3 ADMIN create post -> SUCCESS
      const resAdmin = await fetch(`${BASE}/family-trees/${treeA.id}/news`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin}` },
        body: JSON.stringify({ title: 'Thông báo giỗ tổ', content: 'Kính mời toàn thể gia đình tham dự giỗ tổ.' }),
      });
      assert(resAdmin.status === 201, '2.3 ADMIN create post must be 201');
      postAdminId = (await resAdmin.json()).id;

      // 2.4 OWNER create post -> SUCCESS
      const resOwner = await fetch(`${BASE}/family-trees/${treeA.id}/news`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenOwner}` },
        body: JSON.stringify({ content: 'Chúc cả họ một tuần làm việc an lành.' }),
      });
      assert(resOwner.status === 201, '2.4 OWNER create post must be 201');
      postOwnerId = (await resOwner.json()).id;

      // 2.5 LINKED MEMBER create post -> SUCCESS with generation
      const resLinked = await fetch(`${BASE}/family-trees/${treeA.id}/news`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenViewerLinked}` },
        body: JSON.stringify({ content: 'Cháu thế hệ thứ 3 xin chào mọi người!' }),
      });
      assert(resLinked.status === 201, '2.5 Linked member post must be 201');
      const linkedPost = await resLinked.json();
      assert(linkedPost.author?.generation === 3, `2.5 Linked member generation must be 3, got ${linkedPost.author?.generation}`);

      // 2.6 Non-member tree B tries to create post in tree A -> 403
      const resStrangerPost = await fetch(`${BASE}/family-trees/${treeA.id}/news`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenTreeB}` },
        body: JSON.stringify({ content: 'Phá hoại dòng họ khác' }),
      });
      assert(resStrangerPost.status === 403, '2.6 Non-member create post must be 403');

      results['G2.RBAC_Create'] = 'PASS';
      console.log('✅ GROUP 2: PASS (RBAC Post Creation for all roles + Generation validation)');
    }

    // =========================================================================
    // GROUP 3: RBAC — POST EDIT & DELETE
    // =========================================================================
    console.log('\n--- GROUP 3: RBAC — POST EDIT & DELETE ---');
    {
      // 3.1 Author (VIEWER) edits their own post -> SUCCESS
      const resAuthorEdit = await fetch(`${BASE}/family-trees/${treeA.id}/news/${postViewerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenViewer}` },
        body: JSON.stringify({ content: 'Chào cả nhà, con đã chỉnh sửa lời chào!' }),
      });
      assert(resAuthorEdit.status === 200, `3.1 Author edit must be 200, got ${resAuthorEdit.status}`);
      const updatedPost = await resAuthorEdit.json();
      assert(updatedPost.content.includes('đã chỉnh sửa'), '3.1 Content must be updated');

      // 3.2 Another member (EDITOR) tries to edit VIEWER post -> 403
      const resOtherEdit = await fetch(`${BASE}/family-trees/${treeA.id}/news/${postViewerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenEditor}` },
        body: JSON.stringify({ content: 'Editor sửa trộm bài' }),
      });
      assert(resOtherEdit.status === 403, '3.2 Other member edit must be 403');

      // 3.3 ADMIN edits VIEWER post -> SUCCESS
      const resAdminEdit = await fetch(`${BASE}/family-trees/${treeA.id}/news/${postViewerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin}` },
        body: JSON.stringify({ content: 'Chào cả nhà (Admin đã kiểm duyệt nội dung)' }),
      });
      assert(resAdminEdit.status === 200, '3.3 ADMIN edit must be 200');

      // 3.4 OWNER edits EDITOR post -> SUCCESS
      const resOwnerEdit = await fetch(`${BASE}/family-trees/${treeA.id}/news/${postEditorId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenOwner}` },
        body: JSON.stringify({ content: 'Owner bổ sung thông tin' }),
      });
      assert(resOwnerEdit.status === 200, '3.4 OWNER edit must be 200');

      // 3.5 Another VIEWER tries to delete EDITOR post -> 403
      const resViewerDeleteOther = await fetch(`${BASE}/family-trees/${treeA.id}/news/${postEditorId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokenViewer}` },
      });
      assert(resViewerDeleteOther.status === 403, '3.5 Non-author member delete must be 403');

      // 3.6 Author deletes own post -> SUCCESS
      const resAuthorDelete = await fetch(`${BASE}/family-trees/${treeA.id}/news/${postViewerId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokenViewer}` },
      });
      assert(resAuthorDelete.status === 200, '3.6 Author delete own post must be 200');

      // 3.7 ADMIN deletes EDITOR post -> SUCCESS
      const resAdminDelete = await fetch(`${BASE}/family-trees/${treeA.id}/news/${postEditorId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokenAdmin}` },
      });
      assert(resAdminDelete.status === 200, '3.7 ADMIN delete must be 200');

      results['G3.RBAC_Edit_Delete'] = 'PASS';
      console.log('✅ GROUP 3: PASS (RBAC Post Edit & Delete strictly enforced)');
    }

    // =========================================================================
    // GROUP 4: LIKE & UNLIKE SYSTEM + CONCURRENCY
    // =========================================================================
    console.log('\n--- GROUP 4: LIKE & UNLIKE SYSTEM ---');
    {
      const targetPostId = postOwnerId;

      // 4.1 VIEWER likes postOwnerId -> liked: true, likeCount: 1
      const resLike1 = await fetch(`${BASE}/family-trees/${treeA.id}/news/${targetPostId}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenViewer}` },
      });
      assert(resLike1.status === 201 || resLike1.status === 200, `4.1 Like must succeed, got ${resLike1.status}`);
      const likeData1 = await resLike1.json();
      assert(likeData1.liked === true, '4.1 liked should be true');
      assert(likeData1.likeCount === 1, `4.1 likeCount should be 1, got ${likeData1.likeCount}`);

      // 4.2 ADMIN reacts with HAHA -> liked: true, reaction: 'HAHA', likeCount: 2
      const resLike2 = await fetch(`${BASE}/family-trees/${treeA.id}/news/${targetPostId}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin}` },
        body: JSON.stringify({ type: 'HAHA' }),
      });
      const likeData2 = await resLike2.json();
      assert(likeData2.liked === true && likeData2.likeCount === 2, '4.2 Admin reaction should increment to 2');
      assert(likeData2.reaction === 'HAHA', `4.2 Reaction should be HAHA, got ${likeData2.reaction}`);

      // 4.2b ADMIN switches reaction to WOW -> liked: true, reaction: 'WOW', likeCount remains 2
      const resSwitch = await fetch(`${BASE}/family-trees/${treeA.id}/news/${targetPostId}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin}` },
        body: JSON.stringify({ type: 'WOW' }),
      });
      const switchData = await resSwitch.json();
      assert(switchData.liked === true && switchData.likeCount === 2, '4.2b Switch reaction maintains likeCount 2');
      assert(switchData.reaction === 'WOW', `4.2b Switched reaction should be WOW, got ${switchData.reaction}`);

      // 4.3 VIEWER unlikes targetPostId -> liked: false, likeCount: 1
      const resUnlike = await fetch(`${BASE}/family-trees/${treeA.id}/news/${targetPostId}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenViewer}` },
      });
      const unlikeData = await resUnlike.json();
      assert(unlikeData.liked === false, '4.3 liked should be false');
      assert(unlikeData.likeCount === 1, `4.3 likeCount should be 1, got ${unlikeData.likeCount}`);

      // 4.4 List Likes endpoint verification with reaction
      const resListLikes = await fetch(`${BASE}/family-trees/${treeA.id}/news/${targetPostId}/likes`, {
        headers: { Authorization: `Bearer ${tokenViewer}` },
      });
      assert(resListLikes.status === 200, '4.4 List likes must be 200');
      const likesList = await resListLikes.json();
      assert(Array.isArray(likesList) && likesList.length === 1, '4.4 Likes list must have 1 entry');
      assert(likesList[0].userId === adminUser.id, '4.4 Liker must be adminUser');
      assert(likesList[0].reaction === 'WOW', `4.4 Reaction in list must be WOW, got ${likesList[0].reaction}`);
      assert(likesList[0].displayName === 'Nguyễn Văn Admin', '4.4 Display name must be accurate');
      assert(likesList[0].email === undefined, '4.4 Privacy: email must NOT leak in likes list');

      // 4.5 Concurrency: Simultaneous double-like from same user
      const [race1, race2] = await Promise.all([
        fetch(`${BASE}/family-trees/${treeA.id}/news/${targetPostId}/like`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${tokenEditor}` },
        }),
        fetch(`${BASE}/family-trees/${treeA.id}/news/${targetPostId}/like`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${tokenEditor}` },
        }),
      ]);
      assert(race1.status < 500 && race2.status < 500, '4.5 Concurrent likes must not cause 500 server error');
      const dbLikes = await prisma.newsLike.count({
        where: { newsItemId: targetPostId, userId: editorUser.id },
      });
      assert(dbLikes <= 1, `4.5 Database unique constraint must guarantee at most 1 like, got ${dbLikes}`);

      results['G4.Like_System'] = 'PASS';
      console.log('✅ GROUP 4: PASS (Like/Unlike toggle, Like list & Concurrency race safety)');
    }

    // =========================================================================
    // GROUP 5: COMMENT SYSTEM (CREATE / DELETE / PERMISSIONS / VALIDATION)
    // =========================================================================
    console.log('\n--- GROUP 5: COMMENT SYSTEM ---');
    let commentViewerId = '';
    {
      const targetPostId = postAdminId;

      // 5.1 Empty comment -> 400 Bad Request
      const resEmpty = await fetch(`${BASE}/family-trees/${treeA.id}/news/${targetPostId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenViewer}` },
        body: JSON.stringify({ content: '   ' }),
      });
      assert(resEmpty.status === 400, '5.1 Empty comment must be rejected with 400');

      // 5.2 Comment too long (>2000 chars) -> 400 Bad Request
      const resTooLong = await fetch(`${BASE}/family-trees/${treeA.id}/news/${targetPostId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenViewer}` },
        body: JSON.stringify({ content: 'A'.repeat(2001) }),
      });
      assert(resTooLong.status === 400, '5.2 Overlong comment (>2000 chars) must be rejected with 400');

      // 5.3 Anonymous comment -> 401 Unauthorized
      const resAnonComment = await fetch(`${BASE}/family-trees/${treeA.id}/news/${targetPostId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: 'Spam comment' }),
      });
      assert(resAnonComment.status === 401, '5.3 Anonymous comment must be 401');

      // 5.4 Valid comment from VIEWER -> 201 Created
      const resComment = await fetch(`${BASE}/family-trees/${treeA.id}/news/${targetPostId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenViewer}` },
        body: JSON.stringify({ content: 'Dạ con chúc cả họ năm mới an khang thịnh vượng!' }),
      });
      assert(resComment.status === 201, `5.4 Create comment must be 201, got ${resComment.status}`);
      const commentData = await resComment.json();
      commentViewerId = commentData.id;
      assert(commentData.content.includes('Dạ con chúc cả họ'), '5.4 Content must be stored correctly');
      assert(commentData.author?.userId === viewerUser.id, '5.4 Comment author must match JWT user');
      assert(commentData.author?.displayName === 'Nguyễn Văn Viewer', '5.4 DisplayName must match');
      assert(commentData.author?.role === 'VIEWER', '5.4 Role must be VIEWER');

      // 5.5 Comment from linked member -> contains generation
      const resCommentLinked = await fetch(`${BASE}/family-trees/${treeA.id}/news/${targetPostId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenViewerLinked}` },
        body: JSON.stringify({ content: 'Cháu sẽ về dự đầy đủ ạ!' }),
      });
      assert(resCommentLinked.status === 201, '5.5 Linked member comment must be 201');
      const commentLinkedData = await resCommentLinked.json();
      assert(commentLinkedData.author?.generation === 3, '5.5 Commenter generation must be 3');

      // 5.6 Another member (EDITOR) tries to delete VIEWER comment -> 403
      const resDeleteUnauthorized = await fetch(
        `${BASE}/family-trees/${treeA.id}/news/${targetPostId}/comments/${commentViewerId}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${tokenEditor}` },
        },
      );
      assert(resDeleteUnauthorized.status === 403, '5.6 Non-author member delete comment must be 403');

      // 5.7 ADMIN deletes linked member comment -> 200 SUCCESS
      const resAdminDeleteComment = await fetch(
        `${BASE}/family-trees/${treeA.id}/news/${targetPostId}/comments/${commentLinkedData.id}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${tokenAdmin}` },
        },
      );
      assert(resAdminDeleteComment.status === 200, '5.7 ADMIN delete comment must be 200');

      // 5.8 Author (VIEWER) deletes own comment -> 200 SUCCESS
      const resAuthorDeleteComment = await fetch(
        `${BASE}/family-trees/${treeA.id}/news/${targetPostId}/comments/${commentViewerId}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${tokenViewer}` },
        },
      );
      assert(resAuthorDeleteComment.status === 200, '5.8 Author delete comment must be 200');

      // 5.9 Threaded Replies: VIEWER creates a new root comment
      const resRootComment = await fetch(`${BASE}/family-trees/${treeA.id}/news/${targetPostId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenViewer}` },
        body: JSON.stringify({ content: 'Bình luận gốc cần được trả lời' }),
      });
      assert(resRootComment.status === 201, '5.9 Create root comment for thread test must be 201');
      const rootComment = await resRootComment.json();
      assert(rootComment.parentId === null, '5.9 Root comment must have parentId = null');

      // 5.10 ADMIN replies to root comment with parentId
      const resAdminReply = await fetch(`${BASE}/family-trees/${treeA.id}/news/${targetPostId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin}` },
        body: JSON.stringify({ content: 'Câu trả lời từ Admin', parentId: rootComment.id }),
      });
      assert(resAdminReply.status === 201, '5.10 Reply to root comment must be 201');
      const adminReply = await resAdminReply.json();
      assert(adminReply.parentId === rootComment.id, '5.10 Reply parentId must match root comment id');
      assert(adminReply.author?.role === 'ADMIN', '5.10 Reply author role must be ADMIN');

      // 5.11 EDITOR replies to ADMIN's reply -> backend automatically flattens parentId to rootComment.id
      const resEditorNestedReply = await fetch(`${BASE}/family-trees/${treeA.id}/news/${targetPostId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenEditor}` },
        body: JSON.stringify({ content: '@Nguyễn Văn Admin Em đồng ý kiến', parentId: adminReply.id }),
      });
      assert(resEditorNestedReply.status === 201, '5.11 Nested reply must be 201');
      const editorReply = await resEditorNestedReply.json();
      assert(editorReply.parentId === rootComment.id, '5.11 Nested reply must be flattened to root comment id');

      // 5.12 Verify Feed hierarchy and commentCount
      const resFeedCheck = await fetch(`${BASE}/family-trees/${treeA.id}/news`, {
        headers: { Authorization: `Bearer ${tokenViewer}` },
      });
      assert(resFeedCheck.status === 200, '5.12 Feed check must be 200');
      const feedCheckList = await resFeedCheck.json();
      const targetPostInFeed = feedCheckList.find((p: any) => p.id === targetPostId);
      assert(targetPostInFeed, '5.12 Target post must exist in feed');
      assert(targetPostInFeed.commentCount === 3, `5.12 commentCount should be 3 (1 root + 2 replies), got ${targetPostInFeed.commentCount}`);
      const rootInFeed = targetPostInFeed.comments.find((c: any) => c.id === rootComment.id);
      assert(rootInFeed, '5.12 Root comment must be in root comments array');
      assert(Array.isArray(rootInFeed.replies), '5.12 Root comment must have replies array');
      assert(rootInFeed.replies.length === 2, `5.12 Root comment replies length should be 2, got ${rootInFeed.replies.length}`);

      // 5.13 EDITOR deletes their own reply
      const resDeleteEditorReply = await fetch(
        `${BASE}/family-trees/${treeA.id}/news/${targetPostId}/comments/${editorReply.id}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${tokenEditor}` },
        },
      );
      assert(resDeleteEditorReply.status === 200, '5.13 Delete own reply must be 200');

      // 5.13b Verify feed commentCount after reply deletion
      const resFeedAfterReplyDel = await fetch(`${BASE}/family-trees/${treeA.id}/news`, {
        headers: { Authorization: `Bearer ${tokenViewer}` },
      });
      const feedAfterReplyDel = await resFeedAfterReplyDel.json();
      const postAfterReplyDel = feedAfterReplyDel.find((p: any) => p.id === targetPostId);
      assert(postAfterReplyDel.commentCount === 2, `5.13b commentCount should decrement to 2, got ${postAfterReplyDel.commentCount}`);

      // 5.14 Cascade delete: ADMIN deletes root comment -> database cascades deletion of adminReply
      const resDeleteRootComment = await fetch(
        `${BASE}/family-trees/${treeA.id}/news/${targetPostId}/comments/${rootComment.id}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${tokenAdmin}` },
        },
      );
      assert(resDeleteRootComment.status === 200, '5.14 Delete root comment must be 200');
      const remainingRepliesInDb = await prisma.newsComment.count({
        where: { id: adminReply.id },
      });
      assert(remainingRepliesInDb === 0, '5.14 Admin reply must be cascaded deleted in DB when root comment is deleted');

      // 5.14b Verify feed commentCount after root deletion
      const resFeedAfterRootDel = await fetch(`${BASE}/family-trees/${treeA.id}/news`, {
        headers: { Authorization: `Bearer ${tokenViewer}` },
      });
      const feedAfterRootDel = await resFeedAfterRootDel.json();
      const postAfterRootDel = feedAfterRootDel.find((p: any) => p.id === targetPostId);
      assert(postAfterRootDel.commentCount === 0, `5.14b commentCount should be 0, got ${postAfterRootDel.commentCount}`);

      results['G5.Comment_System'] = 'PASS';
      console.log('✅ GROUP 5: PASS (Comment Creation, Validation, Generation, Threaded Replies, Flattening & Cascade Delete)');
    }

    // =========================================================================
    // GROUP 6: TENANT ISOLATION & IDOR ATTACK RESISTANCE
    // =========================================================================
    console.log('\n--- GROUP 6: TENANT ISOLATION & IDOR DEFENSE ---');
    {
      // Tree B User creates a post in Tree B
      const resTreeBPost = await fetch(`${BASE}/family-trees/${treeB.id}/news`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenTreeB}` },
        body: JSON.stringify({ content: 'Tin mật gia phả dòng họ Lê' }),
      });
      assert(resTreeBPost.status === 201, 'Tree B post creation must succeed');
      const treeBPost = await resTreeBPost.json();

      // 6.1 Cross-tree Like: Tree A user tries to like Tree B post via Tree A route -> 404
      const resCrossLikeA = await fetch(`${BASE}/family-trees/${treeA.id}/news/${treeBPost.id}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenAdmin}` },
      });
      assert(resCrossLikeA.status === 404, `6.1 Cross-tree like via Tree A URL must be 404, got ${resCrossLikeA.status}`);

      // 6.2 Cross-tree Like: Tree A user tries to like Tree B post via Tree B route -> 403
      const resCrossLikeB = await fetch(`${BASE}/family-trees/${treeB.id}/news/${treeBPost.id}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenAdmin}` },
      });
      assert(resCrossLikeB.status === 403, `6.2 Cross-tree like via Tree B URL must be 403, got ${resCrossLikeB.status}`);

      // 6.3 Cross-tree Comment: Tree A user tries to comment on Tree B post -> 404/403
      const resCrossComment = await fetch(`${BASE}/family-trees/${treeA.id}/news/${treeBPost.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin}` },
        body: JSON.stringify({ content: 'Xâm nhập bình luận trái phép' }),
      });
      assert(resCrossComment.status === 404, '6.3 Cross-tree comment must be 404');

      // 6.4 IDOR Payload Tampering: Client supplies falsified authorId & familyTreeId in payload
      const resTamperedPost = await fetch(`${BASE}/family-trees/${treeA.id}/news`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenViewer}` },
        body: JSON.stringify({
          content: 'Thử mạo danh Owner và Tree B',
          authorId: ownerUser.id,
          familyTreeId: treeB.id,
          createdBy: ownerUser.id,
        }),
      });
      assert(resTamperedPost.status === 201, 'Tampered post creation accepted but sanitized');
      const sanitizedPost = await resTamperedPost.json();
      assert(sanitizedPost.familyTreeId === treeA.id, '6.4 Server must force familyTreeId = URL ftId');
      assert(sanitizedPost.author?.userId === viewerUser.id, '6.4 Server must derive authorId strictly from JWT');

      results['G6.Tenant_Isolation'] = 'PASS';
      console.log('✅ GROUP 6: PASS (Absolute Tenant Isolation & IDOR Defense)');
    }

    // =========================================================================
    // GROUP 7: PRIVACY & LEAK AUDIT IN FEED SERIALIZATION
    // =========================================================================
    console.log('\n--- GROUP 7: DATA PRIVACY & LEAK AUDIT ---');
    {
      const resFeed = await fetch(`${BASE}/family-trees/${treeA.id}/news`, {
        headers: { Authorization: `Bearer ${tokenViewer}` },
      });
      assert(resFeed.status === 200, 'Feed fetch must be 200');
      const feedItems = await resFeed.json();
      const serializedJson = JSON.stringify(feedItems);

      // Verify no sensitive fields anywhere in JSON
      assert(!serializedJson.includes('password'), '7.1 Leak Audit: Must NOT contain password');
      assert(!serializedJson.includes('$2b$10$'), '7.2 Leak Audit: Must NOT contain bcrypt passwordHash');
      assert(!serializedJson.includes('@test.com'), '7.3 Leak Audit: Must NOT contain user email addresses');
      assert(!serializedJson.includes('phone'), '7.4 Leak Audit: Must NOT contain phone numbers');

      // Verify feed structure
      for (const item of feedItems) {
        assert(typeof item.id === 'string', 'Feed item must have string id');
        assert(typeof item.likeCount === 'number', 'Feed item must have numeric likeCount');
        assert(typeof item.commentCount === 'number', 'Feed item must have numeric commentCount');
        assert(typeof item.likedByMe === 'boolean', 'Feed item must have boolean likedByMe');
        if (item.author) {
          assert(typeof item.author.userId === 'string', 'Author must have userId');
          assert(typeof item.author.displayName === 'string', 'Author must have displayName');
        }
      }

      results['G7.Privacy_Audit'] = 'PASS';
      console.log('✅ GROUP 7: PASS (Zero Sensitive Data Leaked: No email, phone, or passwordHash)');
    }

    // =========================================================================
    // GROUP 8: DATA PRESERVATION & ZERO DATA LOSS AUDIT
    // =========================================================================
    console.log('\n--- GROUP 8: ZERO DATA LOSS & INTEGRITY AUDIT ---');
    {
      const postCounts = {
        NewsItem: await prisma.newsItem.count(),
        User: await prisma.user.count(),
        Person: await prisma.person.count(),
        FamilyTree: await prisma.familyTree.count(),
        FamilyTreeMember: await prisma.familyTreeMember.count(),
      };
      console.log('📊 Post-Test Data Counts:', JSON.stringify(postCounts));

      assert(postCounts.NewsItem >= preCounts.NewsItem, '8.1 NewsItem count must NOT decrease');
      assert(postCounts.User >= preCounts.User, '8.2 User count must NOT decrease');
      assert(postCounts.Person >= preCounts.Person, '8.3 Person count must NOT decrease');
      assert(postCounts.FamilyTree >= preCounts.FamilyTree, '8.4 FamilyTree count must NOT decrease');
      assert(postCounts.FamilyTreeMember >= preCounts.FamilyTreeMember, '8.5 FamilyTreeMember count must NOT decrease');

      results['G8.Zero_Data_Loss'] = 'PASS';
      console.log('✅ GROUP 8: PASS (Zero Data Loss: Pre-existing database entities preserved)');
    }

    console.log('\n===============================================================');
    console.log('🎉 TỔNG KẾT PHASE 5 AUDIT RESULTS:');
    console.log('===============================================================');
    let passCount = 0;
    for (const [k, v] of Object.entries(results)) {
      console.log(`  ${k}: ${v}`);
      if (v === 'PASS') passCount++;
    }
    console.log(`\nTotal Assertions Checked: ${totalAssertions}`);
    console.log(`Groups Passed: ${passCount}/${Object.keys(results).length}`);
    console.log('===============================================================\n');
  } finally {
    await app.close();
    await prisma.$disconnect();
  }
}

runPhase5Audit().catch((err) => {
  console.error('Audit failed with error:', err);
  process.exit(1);
});
