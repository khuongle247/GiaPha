import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { ValidationPipe } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function runPhase2Audit() {
  console.log('=== KHỞI ĐỘNG INTEGRATION AUDIT: PHASE 2 — THỨ / BIRTH ORDER & SIBLINGS ===\n');

  const app = await NestFactory.create(AppModule, { logger: false });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  const PORT = 4014;
  await app.listen(PORT);
  const BASE = `http://127.0.0.1:${PORT}`;

  let passedTests = 0;
  let totalTests = 0;

  const assert = (condition: boolean, desc: string) => {
    totalTests++;
    if (!condition) {
      console.error(`❌ FAILED: ${desc}`);
      throw new Error(`Phase 2 Assertion Failed: ${desc}`);
    }
    passedTests++;
    console.log(`✅ [${passedTests}] PASS: ${desc}`);
  };

  try {
    const pwdHash = await bcrypt.hash('Password@123', 10);
    const ts = Date.now();

    // Setup Users
    const owner = await prisma.user.create({
      data: { email: `owner-p2-${ts}@test.com`, password: pwdHash, fullName: 'Chủ Cây Phase 2' },
    });
    const viewer = await prisma.user.create({
      data: { email: `viewer-p2-${ts}@test.com`, password: pwdHash, fullName: 'Người Xem Phase 2' },
    });
    const stranger = await prisma.user.create({
      data: { email: `stranger-p2-${ts}@test.com`, password: pwdHash, fullName: 'Người Lạ Phase 2' },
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
    const viewerToken = await login(viewer.email);
    const strangerToken = await login(stranger.email);

    // Setup Trees: Tree 1 & Tree 2 (for cross-tree test)
    const tree1Res = await fetch(`${BASE}/family-trees`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ name: `Gia Tộc Họ Vũ Phase 2 ${ts}` }),
    });
    const tree1 = await tree1Res.json();
    const tree1Id = tree1.id;

    const tree2Res = await fetch(`${BASE}/family-trees`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${strangerToken}` },
      body: JSON.stringify({ name: `Gia Tộc Khác ${ts}` }),
    });
    const tree2 = await tree2Res.json();
    const tree2Id = tree2.id;

    // Add viewer as VIEWER in Tree 1
    await prisma.familyTreeMember.create({
      data: {
        familyTreeId: tree1Id,
        userId: viewer.id,
        role: 'VIEWER',
        status: 'ACTIVE',
      },
    });

    // Helper: Create person
    const createPerson = async (token: string, treeId: string, body: any) => {
      const res = await fetch(`${BASE}/family-trees/${treeId}/persons`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      return { status: res.status, data: await res.json() };
    };

    // Helper: Update person
    const updatePerson = async (token: string, treeId: string, personId: string, body: any) => {
      const res = await fetch(`${BASE}/family-trees/${treeId}/persons/${personId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      return { status: res.status, data: await res.json() };
    };

    // ----------------------------------------------------
    // TEST 1: create Person birthOrder = null
    // ----------------------------------------------------
    const p1 = await createPerson(ownerToken, tree1Id, {
      firstName: 'Văn Một',
      gender: 'MALE',
      birthOrder: null,
    });
    assert(p1.status === 201 && p1.data.birthOrder === null, '1. create Person birthOrder = null thành công và lưu null');

    // ----------------------------------------------------
    // TEST 2: create Person birthOrder = 1
    // ----------------------------------------------------
    const p2 = await createPerson(ownerToken, tree1Id, {
      firstName: 'Văn Hai',
      gender: 'MALE',
      birthOrder: 1,
    });
    assert(p2.status === 201 && p2.data.birthOrder === 1, '2. create Person birthOrder = 1 thành công');

    // ----------------------------------------------------
    // TEST 3: create Person birthOrder = 100
    // ----------------------------------------------------
    const p3 = await createPerson(ownerToken, tree1Id, {
      firstName: 'Văn Ba',
      gender: 'MALE',
      birthOrder: 100,
    });
    assert(p3.status === 201 && p3.data.birthOrder === 100, '3. create Person birthOrder = 100 thành công (giới hạn trên)');

    // ----------------------------------------------------
    // TEST 4: update null → 1
    // ----------------------------------------------------
    const u1 = await updatePerson(ownerToken, tree1Id, p1.data.id, { birthOrder: 1 });
    assert(u1.status === 200 && u1.data.birthOrder === 1, '4. update null → 1 thành công');

    // ----------------------------------------------------
    // TEST 5: update 1 → 2
    // ----------------------------------------------------
    const u2 = await updatePerson(ownerToken, tree1Id, p1.data.id, { birthOrder: 2 });
    assert(u2.status === 200 && u2.data.birthOrder === 2, '5. update 1 → 2 thành công');

    // ----------------------------------------------------
    // TEST 6: update 2 → null (reset to null)
    // ----------------------------------------------------
    const u3 = await updatePerson(ownerToken, tree1Id, p1.data.id, { birthOrder: null });
    assert(u3.status === 200 && u3.data.birthOrder === null, '6. update 2 → null thành công (reset về null)');

    // ----------------------------------------------------
    // TEST 7: reject 0
    // ----------------------------------------------------
    const rej0 = await updatePerson(ownerToken, tree1Id, p1.data.id, { birthOrder: 0 });
    assert(rej0.status === 400, '7. reject birthOrder = 0 (HTTP 400)');

    // ----------------------------------------------------
    // TEST 8: reject -1
    // ----------------------------------------------------
    const rejNeg = await updatePerson(ownerToken, tree1Id, p1.data.id, { birthOrder: -1 });
    assert(rejNeg.status === 400, '8. reject birthOrder = -1 (HTTP 400)');

    // ----------------------------------------------------
    // TEST 9: reject 101
    // ----------------------------------------------------
    const rej101 = await updatePerson(ownerToken, tree1Id, p1.data.id, { birthOrder: 101 });
    assert(rej101.status === 400, '9. reject birthOrder = 101 (HTTP 400)');

    // ----------------------------------------------------
    // TEST 10: reject 1.5 (số thập phân)
    // ----------------------------------------------------
    const rejDec = await updatePerson(ownerToken, tree1Id, p1.data.id, { birthOrder: 1.5 });
    assert(rejDec.status === 400, '10. reject birthOrder = 1.5 (HTTP 400 - số nguyên duy nhất)');

    // ----------------------------------------------------
    // TEST 11: unauthorized VIEWER update → 403
    // ----------------------------------------------------
    const viewerUp = await updatePerson(viewerToken, tree1Id, p1.data.id, { birthOrder: 5 });
    assert(viewerUp.status === 403, '11. unauthorized VIEWER update → 403 Forbidden');

    // ----------------------------------------------------
    // TEST 12: cross-tree update → rejected
    // ----------------------------------------------------
    const crossTreeUp = await updatePerson(strangerToken, tree2Id, p1.data.id, { birthOrder: 5 });
    assert(crossTreeUp.status === 404 || crossTreeUp.status === 400, '12. cross-tree update → rejected (tenant isolation)');

    // ----------------------------------------------------
    // TEST 13: tree-data trả birthOrder
    // ----------------------------------------------------
    const tdRes = await fetch(`${BASE}/family-trees/${tree1Id}/relationships/tree-data`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const td = await tdRes.json();
    assert(tdRes.status === 200 && Array.isArray(td.nodes), '13.1 tree-data endpoint trả về dữ liệu 200');
    const nodeP2 = td.nodes.find((n: any) => n.id === p2.data.id);
    assert(nodeP2 && nodeP2.birthOrder === 1, '13.2 tree-data nodes chứa đúng giá trị birthOrder');

    // ----------------------------------------------------
    // CHUẨN BỊ CHO TEST 14, 15, 16, 17: SIBLING GROUP
    // ----------------------------------------------------
    const father = await createPerson(ownerToken, tree1Id, { firstName: 'Thân Phụ', gender: 'MALE' });
    const mother = await createPerson(ownerToken, tree1Id, { firstName: 'Thân Mẫu', gender: 'FEMALE' });

    await fetch(`${BASE}/family-trees/${tree1Id}/relationships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        type: 'SPOUSE',
        partnerAId: father.data.id,
        partnerBId: mother.data.id,
      }),
    });

    const child1 = await createPerson(ownerToken, tree1Id, {
      firstName: 'Con Cả',
      gender: 'MALE',
      parentIds: [father.data.id, mother.data.id],
      birthOrder: 1,
    });
    const child2 = await createPerson(ownerToken, tree1Id, {
      firstName: 'Con Hai',
      gender: 'FEMALE',
      parentIds: [father.data.id, mother.data.id],
      birthOrder: 2,
    });
    const child3 = await createPerson(ownerToken, tree1Id, {
      firstName: 'Con Ba',
      gender: 'MALE',
      parentIds: [father.data.id, mother.data.id],
      birthOrder: 3,
    });
    const child4 = await createPerson(ownerToken, tree1Id, {
      firstName: 'Con Út Chưa Xác Định',
      gender: 'FEMALE',
      parentIds: [father.data.id, mother.data.id],
      birthOrder: null,
    });

    // ----------------------------------------------------
    // TEST 14: sibling query trả đúng birthOrder
    // ----------------------------------------------------
    const sibRes = await fetch(`${BASE}/family-trees/${tree1Id}/persons/${child1.data.id}/siblings`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const sibData = await sibRes.json();
    assert(sibRes.status === 200, '14.1 GET :pid/siblings trả về HTTP 200');
    assert(Array.isArray(sibData.siblings) && sibData.siblings.length === 4, '14.2 sibling query tìm đúng đầy đủ 4 anh chị em');

    // ----------------------------------------------------
    // TEST 15: sibling sort đúng: [1, 2, 3, null]
    // ----------------------------------------------------
    const orderList = sibData.siblings.map((s: any) => s.birthOrder);
    assert(
      orderList[0] === 1 && orderList[1] === 2 && orderList[2] === 3 && orderList[3] === null,
      `15. sibling sort đúng thứ tự: [${orderList.join(', ')}] (1, 2, 3, null)`,
    );

    // ----------------------------------------------------
    // TEST 16: duplicate birthOrder không tự động overwrite
    // ----------------------------------------------------
    const dupUp = await updatePerson(ownerToken, tree1Id, child3.data.id, { birthOrder: 2 });
    assert(dupUp.status === 200 && dupUp.data.birthOrder === 2, '16.1 cập nhật duplicate birthOrder = 2 thành công');

    const checkC2 = await fetch(`${BASE}/family-trees/${tree1Id}/persons/${child2.data.id}`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const c2Data = await checkC2.json();
    assert(c2Data.birthOrder === 2, '16.2 child2 vẫn giữ nguyên birthOrder = 2 (không bị tự động overwrite)');

    const sibDupRes = await fetch(`${BASE}/family-trees/${tree1Id}/persons/${child1.data.id}/siblings`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const sibDupData = await sibDupRes.json();
    assert(sibDupData.hasDuplicateBirthOrder === true, '16.3 sibling query phát hiện trùng lặp và bật hasDuplicateBirthOrder: true');

    // ----------------------------------------------------
    // TEST 17: existing genealogy relationships không thay đổi sau birthOrder update
    // ----------------------------------------------------
    const relsBefore = await prisma.relationship.findMany({
      where: { familyTreeId: tree1Id },
    });
    const pcCountBefore = relsBefore.filter((r) => r.type === 'PARENT_CHILD').length;
    const spouseCountBefore = relsBefore.filter((r) => r.type === 'SPOUSE').length;

    await updatePerson(ownerToken, tree1Id, child1.data.id, { birthOrder: 5 });

    const relsAfter = await prisma.relationship.findMany({
      where: { familyTreeId: tree1Id },
    });
    const pcCountAfter = relsAfter.filter((r) => r.type === 'PARENT_CHILD').length;
    const spouseCountAfter = relsAfter.filter((r) => r.type === 'SPOUSE').length;

    assert(
      pcCountBefore === pcCountAfter && spouseCountBefore === spouseCountAfter,
      `17. existing genealogy relationships không thay đổi sau khi update birthOrder (PARENT_CHILD: ${pcCountAfter}, SPOUSE: ${spouseCountAfter})`,
    );

    console.log(`\n🎉 TOÀN BỘ ${passedTests}/${totalTests} ASSERTIONS CỦA PHASE 2 ĐÃ PASS 100%!\n`);
  } finally {
    await app.close();
    await prisma.$disconnect();
  }
}

runPhase2Audit().catch((err) => {
  console.error('Audit thất bại:', err);
  process.exit(1);
});
