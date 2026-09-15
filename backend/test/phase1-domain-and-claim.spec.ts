import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { ValidationPipe } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function runPhase1Audit() {
  console.log('=== KHỞI ĐỘNG INTEGRATION AUDIT: PHASE 1 — BIRTH ORDER & CLAIM REQUEST ===\n');

  const app = await NestFactory.create(AppModule, { logger: false });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  const PORT = 4012; // Cổng riêng cho phase 1
  await app.listen(PORT);
  const BASE = `http://127.0.0.1:${PORT}`;

  let passedTests = 0;
  let totalTests = 0;

  const assert = (condition: boolean, desc: string) => {
    totalTests++;
    if (!condition) {
      console.error(`❌ FAILED: ${desc}`);
      throw new Error(`Phase 1 Assertion Failed: ${desc}`);
    }
    passedTests++;
    console.log(`✅ [${passedTests}] PASS: ${desc}`);
  };

  try {
    const pwdHash = await bcrypt.hash('Password@123', 10);
    const ts = Date.now();

    // 1. Tạo Users phục vụ test
    const owner = await prisma.user.create({
      data: { email: `owner-p1-${ts}@test.com`, password: pwdHash, fullName: 'Chủ Gia Phả Phase 1' },
    });
    const claimantA = await prisma.user.create({
      data: { email: `claimant-a-${ts}@test.com`, password: pwdHash, fullName: 'Người Thân A' },
    });
    const claimantB = await prisma.user.create({
      data: { email: `claimant-b-${ts}@test.com`, password: pwdHash, fullName: 'Người Thân B' },
    });
    const stranger = await prisma.user.create({
      data: { email: `stranger-p1-${ts}@test.com`, password: pwdHash, fullName: 'Người Lạ Phase 1' },
    });

    const login = async (email: string) => {
      const res = await fetch(`${BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'Password@123' }),
      });
      const data = await res.json();
      return (data.access_token || data.accessToken) as string;
    };

    const ownerToken = await login(owner.email);
    const claimantAToken = await login(claimantA.email);
    const claimantBToken = await login(claimantB.email);
    const strangerToken = await login(stranger.email);

    // 2. Tạo Gia Phả Tree 1 (Chính) và Tree 2 (Dùng test cross-tree)
    const tree1Res = await fetch(`${BASE}/family-trees`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ name: `Gia Tộc Họ Lê Phase 1 ${ts}`, privacy: 'PUBLIC' }),
    });
    const tree1 = await tree1Res.json();

    const tree2Res = await fetch(`${BASE}/family-trees`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ name: `Gia Tộc Khác Tree 2 ${ts}` }),
    });
    const tree2 = await tree2Res.json();

    console.log('--- PHẦN 1: KIỂM TRA BIRTH ORDER VALIDATION & RETRIEVAL ---');

    // 1. birthOrder null (hợp lệ)
    const pNullRes = await fetch(`${BASE}/family-trees/${tree1.id}/persons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ firstName: 'Không Thứ', lastName: 'Lê' }),
    });
    const pNull = await pNullRes.json();
    assert(pNullRes.status === 201 && pNull.birthOrder === null, 'Tạo Person với birthOrder để trống thành công (birthOrder = null)');

    // 2. birthOrder = 1 (hợp lệ)
    const p1Res = await fetch(`${BASE}/family-trees/${tree1.id}/persons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ firstName: 'Thứ Nhất', lastName: 'Lê', birthOrder: 1 }),
    });
    const p1 = await p1Res.json();
    assert(p1Res.status === 201 && p1.birthOrder === 1, 'Tạo Person với birthOrder = 1 thành công');

    // 3. birthOrder = 2 (hợp lệ)
    const p2Res = await fetch(`${BASE}/family-trees/${tree1.id}/persons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ firstName: 'Thứ Hai', lastName: 'Lê', birthOrder: 2 }),
    });
    const p2 = await p2Res.json();
    assert(p2Res.status === 201 && p2.birthOrder === 2, 'Tạo Person với birthOrder = 2 thành công');

    // 4. birthOrder = 100 (hợp lệ - max)
    const p100Res = await fetch(`${BASE}/family-trees/${tree1.id}/persons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ firstName: 'Thứ Một Trăm', lastName: 'Lê', birthOrder: 100 }),
    });
    const p100 = await p100Res.json();
    assert(p100Res.status === 201 && p100.birthOrder === 100, 'Tạo Person với birthOrder = 100 thành công');

    // 5. birthOrder = 0 rejected (HTTP 400)
    const p0Res = await fetch(`${BASE}/family-trees/${tree1.id}/persons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ firstName: 'Thứ Không', lastName: 'Lê', birthOrder: 0 }),
    });
    assert(p0Res.status === 400, 'Tạo Person với birthOrder = 0 bị từ chối với HTTP 400');

    // 6. birthOrder = -1 rejected (HTTP 400)
    const pNegRes = await fetch(`${BASE}/family-trees/${tree1.id}/persons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ firstName: 'Thứ Âm', lastName: 'Lê', birthOrder: -1 }),
    });
    assert(pNegRes.status === 400, 'Tạo Person với birthOrder = -1 bị từ chối với HTTP 400');

    // 7. decimal rejected (HTTP 400)
    const pDecRes = await fetch(`${BASE}/family-trees/${tree1.id}/persons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ firstName: 'Thứ Lẻ', lastName: 'Lê', birthOrder: 1.5 }),
    });
    assert(pDecRes.status === 400, 'Tạo Person với birthOrder = 1.5 bị từ chối với HTTP 400');

    // Kiểm tra treeData trả về birthOrder chính xác
    const treeDataRes = await fetch(`${BASE}/family-trees/${tree1.id}/relationships/tree-data`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const treeData = await treeDataRes.json();
    const node2 = treeData.nodes.find((n: any) => n.id === p2.id);
    assert(node2 && node2.birthOrder === 2, 'API tree-data trả về trường birthOrder chính xác');

    console.log('\n--- PHẦN 2: KIỂM TRA CLAIM REQUEST & INVARIANTS ---');

    // Tạo thêm nhân vật trên Tree 1 để test claim
    const targetPersonRes = await fetch(`${BASE}/family-trees/${tree1.id}/persons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ firstName: 'Văn Đích', lastName: 'Lê', birthOrder: 2, generation: 2 }),
    });
    const targetPerson = await targetPersonRes.json();

    // Tạo nhân vật trên Tree 2 để test cross-tree
    const tree2PersonRes = await fetch(`${BASE}/family-trees/${tree2.id}/persons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ firstName: 'Người Cây 2', lastName: 'Trần' }),
    });
    const tree2Person = await tree2PersonRes.json();

    // 8. create PENDING
    const claim1Res = await fetch(`${BASE}/family-trees/${tree1.id}/claim-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${claimantAToken}` },
      body: JSON.stringify({ personId: targetPerson.id, note: 'Tôi là con thứ 2 của chi họ Lê' }),
    });
    const claim1 = await claim1Res.json();
    assert(claim1Res.status === 201 && claim1.status === 'PENDING', 'Tạo ClaimRequest ở trạng thái PENDING thành công');

    // 9. duplicate PENDING same Person rejected
    const dupClaimRes = await fetch(`${BASE}/family-trees/${tree1.id}/claim-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${claimantBToken}` },
      body: JSON.stringify({ personId: targetPerson.id }),
    });
    assert(dupClaimRes.status === 409, 'Gửi ClaimRequest trùng cho nhân vật đang PENDING bị từ chối với HTTP 409 (Invariant 2)');

    // 10. cross-tree rejected
    const crossTreeRes = await fetch(`${BASE}/family-trees/${tree1.id}/claim-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${claimantBToken}` },
      body: JSON.stringify({ personId: tree2Person.id }),
    });
    assert(crossTreeRes.status === 404, 'Gửi ClaimRequest với personId thuộc cây khác bị chặn với HTTP 404 (Tenant Isolation)');

    // 11. already CLAIMED rejected
    // Tạo 1 person đã CLAIMED
    const claimedPerson = await prisma.person.create({
      data: { familyTreeId: tree1.id, firstName: 'Đã Có Chủ', lastName: 'Lê', accountStatus: 'CLAIMED' },
    });
    const claimedAttempt = await fetch(`${BASE}/family-trees/${tree1.id}/claim-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${claimantBToken}` },
      body: JSON.stringify({ personId: claimedPerson.id }),
    });
    assert(claimedAttempt.status === 409, 'Gửi ClaimRequest cho nhân vật đã CLAIMED bị từ chối với HTTP 409');

    // 12. cancelled request có thể tạo request mới
    // claimantA hủy request ban đầu
    const cancelRes = await fetch(`${BASE}/family-trees/${tree1.id}/claim-requests/${claim1.id}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${claimantAToken}` },
    });
    assert(cancelRes.status === 201 || cancelRes.status === 200, 'Claimant tự hủy yêu cầu PENDING thành công');

    // Sau khi CANCELLED, claimantB có thể tạo claim request mới cho targetPerson
    const newClaimRes = await fetch(`${BASE}/family-trees/${tree1.id}/claim-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${claimantBToken}` },
      body: JSON.stringify({ personId: targetPerson.id, note: 'Bây giờ tôi xin nhận nhân vật này' }),
    });
    const newClaim = await newClaimRes.json();
    assert(newClaimRes.status === 201 && newClaim.status === 'PENDING', 'Sau khi request cũ bị hủy, request mới cho nhân vật được tạo thành công');

    // 13. approve ClaimRequest và test approve lần 2
    // Thử dùng tài khoản người lạ không có quyền approve
    const strangerApprove = await fetch(`${BASE}/family-trees/${tree1.id}/claim-requests/${newClaim.id}/approve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${strangerToken}` },
    });
    assert(strangerApprove.status === 403, 'Người không có quyền OWNER/ADMIN phê duyệt ClaimRequest bị chặn HTTP 403 (RBAC)');

    // Owner duyệt request
    const ownerApproveRes = await fetch(`${BASE}/family-trees/${tree1.id}/claim-requests/${newClaim.id}/approve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const ownerApprove = await ownerApproveRes.json();
    assert(ownerApproveRes.status === 201 || ownerApproveRes.status === 200, 'Owner duyệt ClaimRequest thành công');

    // Approve lần 2 bị chặn HTTP 400 hoặc 409
    const secondApprove = await fetch(`${BASE}/family-trees/${tree1.id}/claim-requests/${newClaim.id}/approve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert(secondApprove.status === 400 || secondApprove.status === 409, 'Duyệt lần 2 một ClaimRequest đã APPROVED bị chặn với HTTP 400 hoặc 409');

    // 14, 15, 16. Kiểm tra Member record được tạo/cập nhật và Person chuyển CLAIMED
    const updatedTarget = await prisma.person.findUnique({ where: { id: targetPerson.id } });
    assert(updatedTarget?.accountStatus === 'CLAIMED', 'Nhân vật được tự động chuyển sang accountStatus = CLAIMED sau khi approve');

    const claimantBMember = await prisma.familyTreeMember.findUnique({
      where: { familyTreeId_userId: { familyTreeId: tree1.id, userId: claimantB.id } },
    });
    assert(
      Boolean(claimantBMember && claimantBMember.personId === targetPerson.id && claimantBMember.status === 'ACTIVE'),
      'User chưa là member được tự động tạo membership với personId chính xác (Invariant 1)',
    );

    // 15. Kiểm tra existing member được UPDATE thay vì duplicate (Invariant 1)
    // Tạo thêm 1 nhân vật mới
    const personForOwner = await prisma.person.create({
      data: { familyTreeId: tree1.id, firstName: 'Cụ Tổ Trưởng', lastName: 'Lê' },
    });
    // Owner đã là member của tree1 từ khi tạo tree. Tạo claim request cho person này
    const ownerClaim = await prisma.claimRequest.create({
      data: { familyTreeId: tree1.id, userId: owner.id, personId: personForOwner.id, status: 'PENDING' },
    });
    // Approve ownerClaim
    const approveOwner = await fetch(`${BASE}/family-trees/${tree1.id}/claim-requests/${ownerClaim.id}/approve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert(approveOwner.status === 201 || approveOwner.status === 200, 'Duyệt claim cho existing member thành công');

    const ownerMemberships = await prisma.familyTreeMember.findMany({
      where: { familyTreeId: tree1.id, userId: owner.id },
    });
    assert(
      ownerMemberships.length === 1 && ownerMemberships[0].personId === personForOwner.id,
      'Existing member được cập nhật personId tại chỗ, KHÔNG sinh duplicate FamilyTreeMember (Invariant 1)',
    );

    // 17. Person không thể linked vào membership khác (DB @unique)
    let uniqueViolationCaught = false;
    try {
      await prisma.familyTreeMember.create({
        data: { familyTreeId: tree2.id, userId: stranger.id, personId: personForOwner.id },
      });
    } catch (e: any) {
      uniqueViolationCaught = e.code === 'P2002' || e.message?.includes('Unique constraint');
    }
    assert(uniqueViolationCaught, 'Không thể gán 1 Person cho 2 FamilyTreeMember khác nhau (DB @unique toàn hệ thống)');

    // 18. Concurrent / DB Partial Unique Index constraint test
    // Thử insert trực tiếp 2 claim request PENDING cho cùng 1 person ở tầng database
    const testPersonP = await prisma.person.create({
      data: { familyTreeId: tree1.id, firstName: 'Song Hành', lastName: 'Lê' },
    });
    await prisma.claimRequest.create({
      data: { familyTreeId: tree1.id, userId: claimantA.id, personId: testPersonP.id, status: 'PENDING' },
    });
    let dbIndexViolation = false;
    try {
      await prisma.claimRequest.create({
        data: { familyTreeId: tree1.id, userId: stranger.id, personId: testPersonP.id, status: 'PENDING' },
      });
    } catch (e: any) {
      dbIndexViolation = e.code === 'P2002' || e.message?.includes('unique_pending_claim');
    }
    assert(dbIndexViolation, 'PostgreSQL Partial Unique Index chặn thành công 2 yêu cầu PENDING cùng lúc cho 1 Person (Invariant 2)');

    console.log('\n🎉 TOÀN BỘ 18/18 TESTS CỦA PHASE 1 ĐÃ PASS TUYỆT ĐỐI!');
  } finally {
    await app.close();
    await prisma.$disconnect();
  }
}

runPhase1Audit().catch((err) => {
  console.error('LỖI KIỂM THỬ PHASE 1:', err);
  process.exit(1);
});
