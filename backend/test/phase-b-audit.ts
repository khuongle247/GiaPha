import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { ValidationPipe } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function runPhaseBTests() {
  console.log('=== KHỞI ĐỘNG SUITE TEST DATABASE & DOMAIN INTEGRITY (PHASE B) ===\n');

  const app = await NestFactory.create(AppModule, { logger: false });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(4006);
  const BASE = 'http://127.0.0.1:4006';

  const results: Record<string, 'PASS' | 'FAIL'> = {};

  try {
    // Helper login
    const login = async (email: string, password = 'Member@123') => {
      const res = await fetch(`${BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      return data.access_token as string;
    };

    const tokenKhuong = await login('khuong@giapha.com', 'Admin@123');
    const tokenHoa = await login('hoa@giapha.com', 'Member@123');

    // Tạo 2 cây gia phả riêng biệt để test cô lập và toàn vẹn
    const treeA = await prisma.familyTree.create({
      data: {
        name: 'Phase B Test Tree A',
        slug: `phase-b-tree-a-${Date.now()}`,
        creatorId: (await prisma.user.findUniqueOrThrow({ where: { email: 'khuong@giapha.com' } })).id,
      },
    });
    const userKhuong = await prisma.user.findUniqueOrThrow({ where: { email: 'khuong@giapha.com' } });
    await prisma.familyTreeMember.create({
      data: { familyTreeId: treeA.id, userId: userKhuong.id, role: 'OWNER' },
    });

    const treeB = await prisma.familyTree.create({
      data: {
        name: 'Phase B Test Tree B',
        slug: `phase-b-tree-b-${Date.now()}`,
        creatorId: (await prisma.user.findUniqueOrThrow({ where: { email: 'hoa@giapha.com' } })).id,
      },
    });
    const userHoa = await prisma.user.findUniqueOrThrow({ where: { email: 'hoa@giapha.com' } });
    await prisma.familyTreeMember.create({
      data: { familyTreeId: treeB.id, userId: userHoa.id, role: 'OWNER' },
    });

    // Tạo các Person cho Tree A
    const personA1 = await prisma.person.create({
      data: { familyTreeId: treeA.id, firstName: 'A1', lastName: 'Lê' },
    });
    const personA2 = await prisma.person.create({
      data: { familyTreeId: treeA.id, firstName: 'A2', lastName: 'Lê' },
    });
    const personA3 = await prisma.person.create({
      data: { familyTreeId: treeA.id, firstName: 'A3', lastName: 'Lê' },
    });

    // Tạo các Person cho Tree B
    const personB1 = await prisma.person.create({
      data: { familyTreeId: treeB.id, firstName: 'B1', lastName: 'Trần' },
    });
    const personB2 = await prisma.person.create({
      data: { familyTreeId: treeB.id, firstName: 'B2', lastName: 'Trần' },
    });

    // Tạo thêm user phụ để test
    const userX = await prisma.user.create({
      data: { email: `user-x-${Date.now()}@test.com`, password: 'pwd', fullName: 'User X' },
    });
    const userY = await prisma.user.create({
      data: { email: `user-y-${Date.now()}@test.com`, password: 'pwd', fullName: 'User Y' },
    });

    // -------------------------------------------------------------
    // B2: OWNER UNIQUENESS
    // -------------------------------------------------------------
    console.log('--- TEST B2: OWNER UNIQUENESS ---');
    // 1. Thử tạo OWNER thứ hai ở Tree A trực tiếp ở DB level -> Bắt buộc bị PostgreSQL index chặn
    let insertOwner2Blocked = false;
    try {
      await prisma.familyTreeMember.create({
        data: { familyTreeId: treeA.id, userId: userX.id, role: 'OWNER' },
      });
    } catch (e: any) {
      if (e.code === 'P2002' || e.message?.includes('unique_owner_per_tree')) {
        insertOwner2Blocked = true;
      }
    }

    // 2. Transfer ownership hợp lệ qua API
    // Thêm userX làm ADMIN trước
    await prisma.familyTreeMember.create({
      data: { familyTreeId: treeA.id, userId: userX.id, role: 'ADMIN' },
    });
    const resTransfer = await fetch(`${BASE}/family-trees/${treeA.id}/transfer-ownership`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenKhuong}` },
      body: JSON.stringify({ newOwnerUserId: userX.id }),
    });
    const transferSuccess = resTransfer.status === 201;

    // Kiểm tra số lượng OWNER trong treeA sau khi chuyển nhượng
    const ownerCount = await prisma.familyTreeMember.count({
      where: { familyTreeId: treeA.id, role: 'OWNER' },
    });
    const testB2Pass = insertOwner2Blocked && transferSuccess && ownerCount === 1;

    if (testB2Pass) {
      results['B2. OWNER uniqueness (DB partial index + transfer)'] = 'PASS';
      console.log('✅ B2: PASS (Index unique_owner_per_tree chặn tạo 2 OWNER, transfer thành công, duy nhất 1 OWNER)\n');
    } else {
      results['B2. OWNER uniqueness (DB partial index + transfer)'] = 'FAIL';
      console.error('❌ B2: FAIL', { insertOwner2Blocked, transferSuccess, ownerCount });
    }

    // Đổi lại quyền OWNER cho Khương để tiếp tục test
    await prisma.$transaction([
      prisma.familyTreeMember.updateMany({ where: { familyTreeId: treeA.id, role: 'OWNER' }, data: { role: 'ADMIN' } }),
      prisma.familyTreeMember.update({ where: { familyTreeId_userId: { familyTreeId: treeA.id, userId: userKhuong.id } }, data: { role: 'OWNER' } }),
    ]);

    // -------------------------------------------------------------
    // B3: SPOUSE UNIQUENESS
    // -------------------------------------------------------------
    console.log('--- TEST B3: SPOUSE UNIQUENESS ---');
    // 1. Tạo A1 - A2 lần đầu -> 201 Thành công
    const resSpouse1 = await fetch(`${BASE}/family-trees/${treeA.id}/relationships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenKhuong}` },
      body: JSON.stringify({ type: 'SPOUSE', partnerAId: personA1.id, partnerBId: personA2.id }),
    });
    const testB3_1 = resSpouse1.status === 201;

    // 2. Tạo lại A1 - A2 lần hai -> Phải bị Reject (400)
    const resSpouseDup = await fetch(`${BASE}/family-trees/${treeA.id}/relationships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenKhuong}` },
      body: JSON.stringify({ type: 'SPOUSE', partnerAId: personA1.id, partnerBId: personA2.id }),
    });
    const testB3_2 = resSpouseDup.status === 400;

    // 3. Tạo đảo ngược A2 - A1 -> Phải bị Reject (400)
    const resSpouseReverse = await fetch(`${BASE}/family-trees/${treeA.id}/relationships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenKhuong}` },
      body: JSON.stringify({ type: 'SPOUSE', partnerAId: personA2.id, partnerBId: personA1.id }),
    });
    const testB3_3 = resSpouseReverse.status === 400;

    // 4. Thử chèn trực tiếp ở DB level đảo ngược A2-A1 -> Bắt buộc bị PostgreSQL index unique_spouse_per_tree chặn
    let insertSpouseDBBlocked = false;
    try {
      await prisma.relationship.create({
        data: { familyTreeId: treeA.id, type: 'SPOUSE', partnerAId: personA2.id, partnerBId: personA1.id },
      });
    } catch (e: any) {
      if (e.code === 'P2002' || e.message?.includes('unique_spouse_per_tree')) {
        insertSpouseDBBlocked = true;
      }
    }

    // 5. Cặp khác trong Tree B (B1 - B2) -> Thành công
    const resSpouseTreeB = await fetch(`${BASE}/family-trees/${treeB.id}/relationships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenHoa}` },
      body: JSON.stringify({ type: 'SPOUSE', partnerAId: personB1.id, partnerBId: personB2.id }),
    });
    const testB3_5 = resSpouseTreeB.status === 201;

    const testB3Pass = testB3_1 && testB3_2 && testB3_3 && insertSpouseDBBlocked && testB3_5;
    if (testB3Pass) {
      results['B3. SPOUSE uniqueness (A-B, B-A rejection & cross-tree allow)'] = 'PASS';
      console.log('✅ B3: PASS (A-B 201, A-B lần 2 400, B-A đảo ngược 400, DB Index chặn P200, Tree B thành công)\n');
    } else {
      results['B3. SPOUSE uniqueness (A-B, B-A rejection & cross-tree allow)'] = 'FAIL';
      console.error('❌ B3: FAIL', { testB3_1, testB3_2, testB3_3, insertSpouseDBBlocked, testB3_5 });
    }

    // -------------------------------------------------------------
    // B4: RELATIONSHIP INTEGRITY
    // -------------------------------------------------------------
    console.log('--- TEST B4: RELATIONSHIP INTEGRITY ---');
    // 1. Spouse chính mình: partnerA === partnerB -> 400
    const resSelfSpouse = await fetch(`${BASE}/family-trees/${treeA.id}/relationships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenKhuong}` },
      body: JSON.stringify({ type: 'SPOUSE', partnerAId: personA1.id, partnerBId: personA1.id }),
    });
    const testB4_1 = resSelfSpouse.status === 400;

    // 2. Parent-child chính mình: parentId === childId -> 400
    const resSelfParent = await fetch(`${BASE}/family-trees/${treeA.id}/relationships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenKhuong}` },
      body: JSON.stringify({ type: 'PARENT_CHILD', parentId: personA1.id, childId: personA1.id }),
    });
    const testB4_2 = resSelfParent.status === 400;

    // 3. Reference Person không tồn tại -> 404
    const resNonExistent = await fetch(`${BASE}/family-trees/${treeA.id}/relationships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenKhuong}` },
      body: JSON.stringify({ type: 'SPOUSE', partnerAId: personA1.id, partnerBId: '00000000-0000-0000-0000-000000000000' }),
    });
    const testB4_3 = resNonExistent.status === 404;

    const testB4Pass = testB4_1 && testB4_2 && testB4_3;
    if (testB4Pass) {
      results['B4. Relationship domain integrity (Self-spouse, self-parent, non-existent)'] = 'PASS';
      console.log('✅ B4: PASS (Chặn spouse chính mình, chặn cha-con chính mình, chặn person không tồn tại)\n');
    } else {
      results['B4. Relationship domain integrity (Self-spouse, self-parent, non-existent)'] = 'FAIL';
      console.error('❌ B4: FAIL', { testB4_1, testB4_2, testB4_3 });
    }

    // -------------------------------------------------------------
    // B5: CONCURRENCY (Race condition testing)
    // -------------------------------------------------------------
    console.log('--- TEST B5: CONCURRENCY TESTS (Race Conditions) ---');
    // Race condition 1: Hai request đồng thời tạo OWNER trên cùng tree
    const userRace1 = await prisma.user.create({ data: { email: `race1-${Date.now()}@test.com`, password: 'pwd' } });
    const userRace2 = await prisma.user.create({ data: { email: `race2-${Date.now()}@test.com`, password: 'pwd' } });

    const raceOwnerPromises = [
      prisma.familyTreeMember.create({ data: { familyTreeId: treeB.id, userId: userRace1.id, role: 'OWNER' } }).catch((e) => e),
      prisma.familyTreeMember.create({ data: { familyTreeId: treeB.id, userId: userRace2.id, role: 'OWNER' } }).catch((e) => e),
    ];
    await Promise.all(raceOwnerPromises);
    const ownerCountAfterRace = await prisma.familyTreeMember.count({
      where: { familyTreeId: treeB.id, role: 'OWNER' },
    });
    const testB5_1 = ownerCountAfterRace === 1;

    // Race condition 2: Hai request đồng thời tạo SPOUSE A1 - A3 và A3 - A1
    const raceSpousePromises = [
      fetch(`${BASE}/family-trees/${treeA.id}/relationships`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenKhuong}` },
        body: JSON.stringify({ type: 'SPOUSE', partnerAId: personA1.id, partnerBId: personA3.id }),
      }),
      fetch(`${BASE}/family-trees/${treeA.id}/relationships`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenKhuong}` },
        body: JSON.stringify({ type: 'SPOUSE', partnerAId: personA3.id, partnerBId: personA1.id }),
      }),
    ];
    const raceSpouseRes = await Promise.all(raceSpousePromises);
    const statuses = raceSpouseRes.map((r) => r.status);
    const spouseCount = await prisma.relationship.count({
      where: {
        familyTreeId: treeA.id,
        type: 'SPOUSE',
        OR: [
          { partnerAId: personA1.id, partnerBId: personA3.id },
          { partnerAId: personA3.id, partnerBId: personA1.id },
        ],
      },
    });
    const testB5_2 = spouseCount === 1 && statuses.includes(201) && statuses.includes(400);

    // Race condition 3: Hai request đồng thời accept cùng 1 invitation
    const emailTargetRace = `target-race-${Date.now()}@test.com`;
    await fetch(`${BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailTargetRace, password: 'Password@123', fullName: 'Target Race' }),
    });
    const userTargetRace = await prisma.user.findUniqueOrThrow({ where: { email: emailTargetRace } });
    const tokenTargetRace = await login(emailTargetRace, 'Password@123');

    const invRace = await prisma.invitation.create({
      data: {
        familyTreeId: treeA.id,
        inviterUserId: userKhuong.id,
        targetEmail: emailTargetRace,
        token: `race-invite-${Date.now()}`,
        role: 'VIEWER',
      },
    });
    const raceAcceptPromises = [
      fetch(`${BASE}/invitations/${invRace.token}/accept`, { method: 'POST', headers: { Authorization: `Bearer ${tokenTargetRace}` } }),
      fetch(`${BASE}/invitations/${invRace.token}/accept`, { method: 'POST', headers: { Authorization: `Bearer ${tokenTargetRace}` } }),
    ];
    const raceAcceptRes = await Promise.all(raceAcceptPromises);
    const raceAcceptStatuses = raceAcceptRes.map((r) => r.status);
    const memberTargetRaceCount = await prisma.familyTreeMember.count({
      where: { familyTreeId: treeA.id, userId: userTargetRace.id },
    });
    const testB5_3 = memberTargetRaceCount === 1 && raceAcceptStatuses.includes(201);

    // Race condition 4: Hai request đồng thời claim cùng 1 Person
    const personToClaim = await prisma.person.create({
      data: { familyTreeId: treeA.id, firstName: 'ClaimMe', lastName: 'Lê', accountStatus: 'UNCLAIMED' },
    });
    const userClaim1 = await prisma.user.create({ data: { email: `claim1-${Date.now()}@test.com`, password: 'pwd' } });
    const userClaim2 = await prisma.user.create({ data: { email: `claim2-${Date.now()}@test.com`, password: 'pwd' } });

    const raceClaimPromises = [
      prisma.familyTreeMember.create({ data: { familyTreeId: treeA.id, userId: userClaim1.id, personId: personToClaim.id, role: 'VIEWER' } }).catch((e) => e),
      prisma.familyTreeMember.create({ data: { familyTreeId: treeA.id, userId: userClaim2.id, personId: personToClaim.id, role: 'VIEWER' } }).catch((e) => e),
    ];
    await Promise.all(raceClaimPromises);
    const claimedCount = await prisma.familyTreeMember.count({ where: { personId: personToClaim.id } });
    const testB5_4 = claimedCount === 1;

    const testB5Pass = testB5_1 && testB5_2 && testB5_3 && testB5_4;
    if (testB5Pass) {
      results['B5. Concurrency & race condition invariants'] = 'PASS';
      console.log('✅ B5: PASS (Race OWNER -> 1, Race SPOUSE -> 1, Race Accept -> 1, Race Claim Person -> 1)\n');
    } else {
      results['B5. Concurrency & race condition invariants'] = 'FAIL';
      console.error('❌ B5: FAIL', { testB5_1, testB5_2, testB5_3, testB5_4, ownerCountAfterRace, spouseCount, memberTargetRaceCount, claimedCount });
    }

    // -------------------------------------------------------------
    // B6: MULTI-TENANT DATABASE INTEGRITY (Cross-tree checks)
    // -------------------------------------------------------------
    console.log('--- TEST B6: MULTI-TENANT DATABASE INTEGRITY ---');
    // 1. Thử tạo relationship giữa Person A1 (Tree A) và Person B1 (Tree B) -> Phải bị 404
    const resCrossRel = await fetch(`${BASE}/family-trees/${treeA.id}/relationships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenKhuong}` },
      body: JSON.stringify({ type: 'PARENT_CHILD', parentId: personA1.id, childId: personB1.id }),
    });
    const testB6_1 = resCrossRel.status === 404;

    // 2. Thử tạo relationship SPOUSE giữa Person A1 (Tree A) và Person B1 (Tree B) -> Phải bị 404
    const resCrossSpouse = await fetch(`${BASE}/family-trees/${treeA.id}/relationships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenKhuong}` },
      body: JSON.stringify({ type: 'SPOUSE', partnerAId: personA1.id, partnerBId: personB1.id }),
    });
    const testB6_2 = resCrossSpouse.status === 404;

    // 3. Thử tạo invitation ở Tree A nhưng gán personId của Person B1 (Tree B) -> Phải bị 404
    const resCrossInv = await fetch(`${BASE}/family-trees/${treeA.id}/invitations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenKhuong}` },
      body: JSON.stringify({ targetEmail: 'cross-test@test.com', personId: personB1.id, role: 'VIEWER' }),
    });
    const testB6_3 = resCrossInv.status === 404;

    const testB6Pass = testB6_1 && testB6_2 && testB6_3;
    if (testB6Pass) {
      results['B6. Multi-tenant database integrity (Cross-tree relationships & invitations blocked)'] = 'PASS';
      console.log('✅ B6: PASS (Chặn cross-tree parent-child 404, chặn cross-tree spouse 404, chặn cross-tree invitation person 404)\n');
    } else {
      results['B6. Multi-tenant database integrity (Cross-tree relationships & invitations blocked)'] = 'FAIL';
      console.error('❌ B6: FAIL', { testB6_1, testB6_2, testB6_3 });
    }

    console.log('\n=========================================');
    console.log('TỔNG HỢP KẾT QUẢ TEST PHASE B:');
    console.log('=========================================');
    for (const [k, v] of Object.entries(results)) {
      console.log(`${v === 'PASS' ? '✅' : '❌'} ${k}: ${v}`);
    }

    const allPassed = Object.values(results).every((r) => r === 'PASS');
    if (!allPassed) {
      process.exitCode = 1;
    }
  } finally {
    await app.close();
    await prisma.$disconnect();
  }
}

runPhaseBTests().catch((e) => {
  console.error('Lỗi khi chạy phase B test suite:', e);
  process.exit(1);
});
