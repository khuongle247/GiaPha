import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { ValidationPipe } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function runPhase3Audit() {
  console.log('=== KHỞI ĐỘNG INTEGRATION AUDIT: PHASE 3 — KINSHIP ENGINE ===\n');

  const app = await NestFactory.create(AppModule, { logger: false });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  const PORT = 4016;
  await app.listen(PORT);
  const BASE = `http://127.0.0.1:${PORT}`;

  let passedTests = 0;
  let totalTests = 0;

  const assert = (condition: boolean, desc: string) => {
    totalTests++;
    if (!condition) {
      console.error(`❌ FAILED: ${desc}`);
      throw new Error(`Phase 3 Assertion Failed: ${desc}`);
    }
    passedTests++;
    console.log(`✅ [${passedTests}] PASS: ${desc}`);
  };

  try {
    const pwdHash = await bcrypt.hash('Password@123', 10);
    const ts = Date.now();

    // 1. Setup Users
    const owner = await prisma.user.create({
      data: { email: `owner-p3-${ts}@test.com`, password: pwdHash, fullName: 'Chủ Cây Phase 3' },
    });
    const stranger = await prisma.user.create({
      data: { email: `stranger-p3-${ts}@test.com`, password: pwdHash, fullName: 'Người Lạ Phase 3' },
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
    const strangerToken = await login(stranger.email);

    // 2. Setup Trees: Tree 1 (chính) và Tree 2 (cho test cross-tree isolation)
    const tree1Res = await fetch(`${BASE}/family-trees`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ name: `Gia Phả Phức Hợp Phase 3 ${ts}` }),
    });
    const tree1 = await tree1Res.json();
    const tree1Id = tree1.id;

    const tree2Res = await fetch(`${BASE}/family-trees`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${strangerToken}` },
      body: JSON.stringify({ name: `Gia Phả Biệt Lập ${ts}` }),
    });
    const tree2 = await tree2Res.json();
    const tree2Id = tree2.id;

    // Helper: Tạo Person
    const createPerson = async (treeId: string, body: any) => {
      const res = await fetch(`${BASE}/family-trees/${treeId}/persons`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify(body),
      });
      return await res.json();
    };

    // Helper: Tạo Relationship
    const createRel = async (treeId: string, body: any) => {
      const res = await fetch(`${BASE}/family-trees/${treeId}/relationships`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify(body),
      });
      return await res.json();
    };

    // Helper: Query Kinship
    const getKinship = async (token: string | null, treeId: string, viewerId: string, targetId: string) => {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${BASE}/family-trees/${treeId}/persons/${viewerId}/kinship/${targetId}`, {
        headers,
      });
      return { status: res.status, data: await res.json() };
    };

    // =========================================================================
    // DỰNG ĐỒ THỊ GIA PHẢ CHUẨN ĐỂ KIỂM THỬ TOÀN DIỆN:
    //
    //              [Ông Nội] ⚭ [Bà Nội]          [Ông Ngoại] ⚭ [Bà Ngoại]
    //            /     |     \                          /     \
    //      [Bác Nam] [Cha] [Cô Hoa]                 [Mẹ]   [Cậu Hùng]   [Dì Mai]
    //      (thứ 1)   (thứ 2)                         |
    //                +-------------------------------+
    //                                |
    //          +---------------------+---------------------+
    //          |                     |                     |
    //     [Anh Cả]                [Tôi]                 [Em Gái]
    //     (MALE, thứ 1)        (MALE, thứ 2)        (FEMALE, thứ 3)
    //          |                     |
    //       [Cháu Đích Tôn]       ⚭ [Vợ Tôi]
    //                                |
    //                         +------+------+
    //                         |             |
    //                    [Con Trai]    [Con Gái]
    // =========================================================================

    // Nhánh Nội: Thế hệ 1 (Ông Bà Nội)
    const ongNoi = await createPerson(tree1Id, { firstName: 'Văn Phúc', lastName: 'Nguyễn', gender: 'MALE', birthOrder: 1 });
    const baNoi = await createPerson(tree1Id, { firstName: 'Thị Lành', lastName: 'Trần', gender: 'FEMALE', birthOrder: 1 });
    await createRel(tree1Id, { type: 'SPOUSE', partnerAId: ongNoi.id, partnerBId: baNoi.id });

    // Nhánh Nội: Thế hệ 2 (Bác Nam thứ 1, Cha thứ 2, Chú Bình thứ 3, Cô Hoa)
    const bacNam = await createPerson(tree1Id, { firstName: 'Văn Nam', lastName: 'Nguyễn', gender: 'MALE', birthOrder: 1, parentIds: [ongNoi.id, baNoi.id] });
    const cha = await createPerson(tree1Id, { firstName: 'Văn Hùng', lastName: 'Nguyễn', gender: 'MALE', birthOrder: 2, parentIds: [ongNoi.id, baNoi.id] });
    const chuBinh = await createPerson(tree1Id, { firstName: 'Văn Bình', lastName: 'Nguyễn', gender: 'MALE', birthOrder: 3, parentIds: [ongNoi.id, baNoi.id] });
    const coHoa = await createPerson(tree1Id, { firstName: 'Thị Hoa', lastName: 'Nguyễn', gender: 'FEMALE', birthOrder: 4, parentIds: [ongNoi.id, baNoi.id] });

    // Nhánh Ngoại: Thế hệ 1 (Ông Bà Ngoại)
    const ongNgoai = await createPerson(tree1Id, { firstName: 'Đình Cương', lastName: 'Lê', gender: 'MALE', birthOrder: 1 });
    const baNgoai = await createPerson(tree1Id, { firstName: 'Thị Mùi', lastName: 'Phạm', gender: 'FEMALE', birthOrder: 1 });
    await createRel(tree1Id, { type: 'SPOUSE', partnerAId: ongNgoai.id, partnerBId: baNgoai.id });

    // Nhánh Ngoại: Thế hệ 2 (Mẹ, Cậu Hùng, Dì Mai)
    const me = await createPerson(tree1Id, { firstName: 'Thị Lan', lastName: 'Lê', gender: 'FEMALE', birthOrder: 1, parentIds: [ongNgoai.id, baNgoai.id] });
    const cauHung = await createPerson(tree1Id, { firstName: 'Đình Hùng', lastName: 'Lê', gender: 'MALE', birthOrder: 2, parentIds: [ongNgoai.id, baNgoai.id] });
    const diMai = await createPerson(tree1Id, { firstName: 'Thị Mai', lastName: 'Lê', gender: 'FEMALE', birthOrder: 3, parentIds: [ongNgoai.id, baNgoai.id] });

    // Hôn nhân Cha & Mẹ
    await createRel(tree1Id, { type: 'SPOUSE', partnerAId: cha.id, partnerBId: me.id });

    // Thế hệ 3: Anh Cả (thứ 1), Chị Hai (thứ 2), Tôi (thứ 3), Em Trai (thứ 4), Em Gái (thứ 5)
    const anhCa = await createPerson(tree1Id, { firstName: 'Văn Minh', lastName: 'Nguyễn', gender: 'MALE', birthOrder: 1, parentIds: [cha.id, me.id] });
    const chiHai = await createPerson(tree1Id, { firstName: 'Thị Nga', lastName: 'Nguyễn', gender: 'FEMALE', birthOrder: 2, parentIds: [cha.id, me.id] });
    const toi = await createPerson(tree1Id, { firstName: 'Văn An', lastName: 'Nguyễn', gender: 'MALE', birthOrder: 3, parentIds: [cha.id, me.id] });
    const emTrai = await createPerson(tree1Id, { firstName: 'Văn Đức', lastName: 'Nguyễn', gender: 'MALE', birthOrder: 4, parentIds: [cha.id, me.id] });
    const emGai = await createPerson(tree1Id, { firstName: 'Thị Mai', lastName: 'Nguyễn', gender: 'FEMALE', birthOrder: 5, parentIds: [cha.id, me.id] });

    // Hôn phối của Tôi: Vợ Tôi
    const voToi = await createPerson(tree1Id, { firstName: 'Thị Tuyết', lastName: 'Đỗ', gender: 'FEMALE', birthOrder: 1 });
    await createRel(tree1Id, { type: 'SPOUSE', partnerAId: toi.id, partnerBId: voToi.id });

    // Thế hệ 4: Con Trai & Con Gái của Tôi
    const conTrai = await createPerson(tree1Id, { firstName: 'Văn Khang', lastName: 'Nguyễn', gender: 'MALE', birthOrder: 1, parentIds: [toi.id, voToi.id] });
    const conGai = await createPerson(tree1Id, { firstName: 'Thị Thảo', lastName: 'Nguyễn', gender: 'FEMALE', birthOrder: 2, parentIds: [toi.id, voToi.id] });

    // Cháu nội của Tôi (con của con trai)
    const chauNoi = await createPerson(tree1Id, { firstName: 'Văn Lộc', lastName: 'Nguyễn', gender: 'MALE', birthOrder: 1, parentIds: [conTrai.id] });

    console.log('--- NHÓM 1: DIRECT RELATIONSHIPS (1 - 7) ---');
    // 1. self → tôi
    const k1 = await getKinship(ownerToken, tree1Id, toi.id, toi.id);
    assert(k1.data.code === 'SELF' && k1.data.label === 'tôi' && k1.data.confidence === 'EXACT', '1. self → tôi (EXACT)');

    // 2. father → cha
    const k2 = await getKinship(ownerToken, tree1Id, toi.id, cha.id);
    assert(k2.data.code === 'FATHER' && k2.data.label === 'cha' && k2.data.confidence === 'EXACT', '2. father → cha (EXACT)');

    // 3. mother → mẹ
    const k3 = await getKinship(ownerToken, tree1Id, toi.id, me.id);
    assert(k3.data.code === 'MOTHER' && k3.data.label === 'mẹ' && k3.data.confidence === 'EXACT', '3. mother → mẹ (EXACT)');

    // 4. son → con
    const k4 = await getKinship(ownerToken, tree1Id, toi.id, conTrai.id);
    assert(k4.data.code === 'SON' && k4.data.label === 'con' && k4.data.confidence === 'EXACT', '4. son → con (EXACT)');

    // 5. daughter → con
    const k5 = await getKinship(ownerToken, tree1Id, toi.id, conGai.id);
    assert(k5.data.code === 'DAUGHTER' && k5.data.label === 'con' && k5.data.confidence === 'EXACT', '5. daughter → con (EXACT)');

    // 6. spouse male → chồng (từ góc nhìn của Vợ Tôi)
    const k6 = await getKinship(ownerToken, tree1Id, voToi.id, toi.id);
    assert(k6.data.code === 'HUSBAND' && k6.data.label === 'chồng' && k6.data.confidence === 'EXACT', '6. spouse male → chồng (EXACT)');

    // 7. spouse female → vợ (từ góc nhìn của Tôi)
    const k7 = await getKinship(ownerToken, tree1Id, toi.id, voToi.id);
    assert(k7.data.code === 'WIFE' && k7.data.label === 'vợ' && k7.data.confidence === 'EXACT', '7. spouse female → vợ (EXACT)');

    console.log('\n--- NHÓM 2: GRANDPARENTS (8 - 11) ---');
    // 8. father's father → ông nội
    const k8 = await getKinship(ownerToken, tree1Id, toi.id, ongNoi.id);
    assert(k8.data.code === 'PATERNAL_GRANDFATHER' && k8.data.label === 'ông nội' && k8.data.confidence === 'EXACT', '8. father\'s father → ông nội (EXACT)');

    // 9. father's mother → bà nội
    const k9 = await getKinship(ownerToken, tree1Id, toi.id, baNoi.id);
    assert(k9.data.code === 'PATERNAL_GRANDMOTHER' && k9.data.label === 'bà nội' && k9.data.confidence === 'EXACT', '9. father\'s mother → bà nội (EXACT)');

    // 10. mother's father → ông ngoại
    const k10 = await getKinship(ownerToken, tree1Id, toi.id, ongNgoai.id);
    assert(k10.data.code === 'MATERNAL_GRANDFATHER' && k10.data.label === 'ông ngoại' && k10.data.confidence === 'EXACT', '10. mother\'s father → ông ngoại (EXACT)');

    // 11. mother's mother → bà ngoại
    const k11 = await getKinship(ownerToken, tree1Id, toi.id, baNgoai.id);
    assert(k11.data.code === 'MATERNAL_GRANDMOTHER' && k11.data.label === 'bà ngoại' && k11.data.confidence === 'EXACT', '11. mother\'s mother → bà ngoại (EXACT)');

    console.log('\n--- NHÓM 3: SIBLINGS (12 - 17) ---');
    // 12. older male sibling → anh (thứ 1 < thứ 3)
    const k12 = await getKinship(ownerToken, tree1Id, toi.id, anhCa.id);
    assert(k12.data.code === 'OLDER_BROTHER' && k12.data.label === 'anh' && k12.data.confidence === 'EXACT', '12. older male sibling → anh (EXACT)');

    // 13. older female sibling → chị (thứ 2 < thứ 3)
    const k13 = await getKinship(ownerToken, tree1Id, toi.id, chiHai.id);
    assert(k13.data.code === 'OLDER_SISTER' && k13.data.label === 'chị' && k13.data.confidence === 'EXACT', '13. older female sibling → chị (EXACT)');

    // 14. younger male sibling → em (thứ 4 > thứ 3)
    const k14 = await getKinship(ownerToken, tree1Id, toi.id, emTrai.id);
    assert(k14.data.code === 'YOUNGER_SIBLING' && k14.data.label === 'em' && k14.data.confidence === 'EXACT', '14. younger male sibling → em (EXACT)');

    // 15. younger female sibling → em (thứ 5 > thứ 3)
    const k15 = await getKinship(ownerToken, tree1Id, toi.id, emGai.id);
    assert(k15.data.code === 'YOUNGER_SIBLING' && k15.data.label === 'em' && k15.data.confidence === 'EXACT', '15. younger female sibling → em (EXACT)');

    // 16. missing birthOrder → ambiguous / partial
    const siblingNullOrder = await createPerson(tree1Id, {
      firstName: 'Em Chưa Biết Thứ',
      gender: 'MALE',
      parentIds: [cha.id, me.id],
      birthOrder: null,
    });
    const k16 = await getKinship(ownerToken, tree1Id, toi.id, siblingNullOrder.id);
    assert(k16.data.confidence === 'AMBIGUOUS' && k16.data.label === 'anh/chị/em', '16. missing birthOrder → ambiguous (label: anh/chị/em)');

    // 17. duplicate birthOrder → ambiguous
    const siblingDupOrder = await createPerson(tree1Id, {
      firstName: 'Người Trùng Thứ',
      gender: 'MALE',
      parentIds: [cha.id, me.id],
      birthOrder: 3, // trùng với Tôi (thứ 3)
    });
    const k17 = await getKinship(ownerToken, tree1Id, toi.id, siblingDupOrder.id);
    assert(k17.data.confidence === 'AMBIGUOUS' && k17.data.label === 'anh/chị/em', '17. duplicate birthOrder → ambiguous (không tự đoán)');

    console.log('\n--- NHÓM 4: FATHER SIDE UNCLES & AUNTS (18 - 20) ---');
    // 18. older brother of father → bác (Bác Nam thứ 1 < Cha thứ 2)
    const k18 = await getKinship(ownerToken, tree1Id, toi.id, bacNam.id);
    assert(k18.data.code === 'PATERNAL_OLDER_UNCLE' && k18.data.label === 'bác' && k18.data.confidence === 'EXACT', '18. older brother of father → bác (EXACT)');

    // 19. younger brother of father → chú (Chú Bình thứ 3 > Cha thứ 2)
    const k19 = await getKinship(ownerToken, tree1Id, toi.id, chuBinh.id);
    assert(k19.data.code === 'PATERNAL_YOUNGER_UNCLE' && k19.data.label === 'chú' && k19.data.confidence === 'EXACT', '19. younger brother of father → chú (EXACT)');

    // 20. sister of father → cô (Cô Hoa)
    const k20 = await getKinship(ownerToken, tree1Id, toi.id, coHoa.id);
    assert(k20.data.code === 'PATERNAL_AUNT' && k20.data.label === 'cô' && k20.data.confidence === 'EXACT', '20. sister of father → cô (EXACT)');

    console.log('\n--- NHÓM 5: MOTHER SIDE UNCLES & AUNTS (21 - 22) ---');
    // 21. brother of mother → cậu (Cậu Hùng)
    const k21 = await getKinship(ownerToken, tree1Id, toi.id, cauHung.id);
    assert(k21.data.code === 'MATERNAL_UNCLE' && k21.data.label === 'cậu' && k21.data.confidence === 'EXACT', '21. brother of mother → cậu (EXACT)');

    // 22. sister of mother → dì (Dì Mai)
    const k22 = await getKinship(ownerToken, tree1Id, toi.id, diMai.id);
    assert(k22.data.code === 'MATERNAL_AUNT' && k22.data.label === 'dì' && k22.data.confidence === 'EXACT', '22. sister of mother → dì (EXACT)');

    console.log('\n--- NHÓM 6: DESCENDANTS (23 - 24) ---');
    // 23. child → con
    const k23 = await getKinship(ownerToken, tree1Id, toi.id, conTrai.id);
    assert(k23.data.label === 'con' && k23.data.confidence === 'EXACT', '23. child → con (EXACT)');

    // 24. grandchild → cháu (Tôi -> Con Trai -> Cháu Đích Tôn)
    const k24 = await getKinship(ownerToken, tree1Id, toi.id, chauNoi.id);
    assert(k24.data.code === 'GRANDCHILD' && k24.data.label === 'cháu' && k24.data.confidence === 'EXACT', '24. grandchild → cháu (EXACT)');

    console.log('\n--- NHÓM 7: GRAPH & EDGE CASES (25 - 30) ---');
    // 25. multiple roots: Cụ tổ nhánh khác độc lập
    const separateRoot = await createPerson(tree1Id, { firstName: 'Cụ Tổ Độc Lập', gender: 'MALE', generation: 1 });
    const k25 = await getKinship(ownerToken, tree1Id, toi.id, separateRoot.id);
    assert(k25.data.code === 'UNKNOWN' && k25.data.confidence === 'UNKNOWN', '25. multiple roots (nhánh không liên kết) → UNKNOWN');

    // 26. disconnected persons → UNKNOWN
    const disconnected = await createPerson(tree1Id, { firstName: 'Người Rời Rạc', gender: 'FEMALE' });
    const k26 = await getKinship(ownerToken, tree1Id, toi.id, disconnected.id);
    assert(k26.data.code === 'UNKNOWN' && k26.data.confidence === 'UNKNOWN', '26. disconnected persons → UNKNOWN');

    // 27. malformed cycle: đảm bảo có visited set & max depth không treo infinite loop
    // Tạo 2 node A và B tạo chu trình ảo trực tiếp trong DB
    const nodeA = await createPerson(tree1Id, { firstName: 'Cycle A', gender: 'MALE' });
    const nodeB = await createPerson(tree1Id, { firstName: 'Cycle B', gender: 'FEMALE' });
    await prisma.relationship.create({ data: { familyTreeId: tree1Id, type: 'PARENT_CHILD', parentId: nodeA.id, childId: nodeB.id } });
    await prisma.relationship.create({ data: { familyTreeId: tree1Id, type: 'PARENT_CHILD', parentId: nodeB.id, childId: nodeA.id } });
    const k27 = await getKinship(ownerToken, tree1Id, nodeA.id, nodeB.id);
    assert(k27.status === 200, '27. malformed cycle → không infinite loop, trả về 200 an toàn');

    // 28. multiple spouses: Cha có người vợ thứ 2 (Dì ghẻ), kiểm tra tính deterministic
    const diGhe = await createPerson(tree1Id, { firstName: 'Thị Hậu', gender: 'FEMALE' });
    await createRel(tree1Id, { type: 'SPOUSE', partnerAId: cha.id, partnerBId: diGhe.id, spouseStatus: 'MARRIED' });
    const k28 = await getKinship(ownerToken, tree1Id, cha.id, me.id);
    assert(k28.data.code === 'WIFE' && k28.data.label === 'vợ', '28. multiple spouses → tính toán deterministic chính xác');

    // 29. multiple parents: Con nuôi có 3 cha mẹ không làm crash engine
    const conNuoi = await createPerson(tree1Id, { firstName: 'Con Nuôi', gender: 'MALE' });
    await prisma.relationship.create({ data: { familyTreeId: tree1Id, type: 'PARENT_CHILD', parentId: cha.id, childId: conNuoi.id, parentKind: 'ADOPTIVE' } });
    await prisma.relationship.create({ data: { familyTreeId: tree1Id, type: 'PARENT_CHILD', parentId: me.id, childId: conNuoi.id, parentKind: 'ADOPTIVE' } });
    await prisma.relationship.create({ data: { familyTreeId: tree1Id, type: 'PARENT_CHILD', parentId: diGhe.id, childId: conNuoi.id, parentKind: 'ADOPTIVE' } });
    const k29 = await getKinship(ownerToken, tree1Id, toi.id, conNuoi.id);
    assert(k29.status === 200, '29. multiple parents (>2) → không crash, xử lý an toàn');

    // 30. ambiguous multiple paths
    // Giả sử có 1 người vừa là con của Bác Nam vừa là con của Cậu Hùng (hôn nhân cận huyết họ hàng xa)
    const cousinCross = await createPerson(tree1Id, { firstName: 'Cháu Đa Nhánh', gender: 'MALE' });
    await prisma.relationship.create({ data: { familyTreeId: tree1Id, type: 'PARENT_CHILD', parentId: bacNam.id, childId: cousinCross.id } });
    await prisma.relationship.create({ data: { familyTreeId: tree1Id, type: 'PARENT_CHILD', parentId: cauHung.id, childId: cousinCross.id } });
    const k30 = await getKinship(ownerToken, tree1Id, toi.id, cousinCross.id);
    assert(k30.status === 200, '30. ambiguous multiple paths → xử lý êm thuận không văng lỗi');

    console.log('\n--- NHÓM 8: BẢO MẬT & PHÂN QUYỀN (31 - 33) ---');
    // 31. cross-tree viewer/target rejected
    const personInTree2 = await createPerson(tree2Id, { firstName: 'Người Cây 2', gender: 'MALE' });
    const k31 = await getKinship(ownerToken, tree1Id, toi.id, personInTree2.id);
    assert(k31.status === 404 || k31.status === 400, '31. cross-tree viewer/target rejected (HTTP 404/400)');

    // 32. unauthorized tree access rejected: Stranger truy cập Tree 1 (private)
    const k32 = await getKinship(strangerToken, tree1Id, toi.id, cha.id);
    assert(k32.status === 403, '32. unauthorized tree access rejected (HTTP 403 Forbidden)');

    // 33. public tree privacy respected: Anonymous truy cập cây PUBLIC
    // Bật cây 1 thành PUBLIC
    await prisma.familyTree.update({
      where: { id: tree1Id },
      data: { privacy: 'PUBLIC' },
    });
    const k33 = await getKinship(null, tree1Id, toi.id, cha.id);
    assert(k33.status === 200 && k33.data.code === 'FATHER', '33. public tree privacy respected (cho phép đọc ẩn danh khi public)');

    console.log('\n--- NHÓM 9: CRITICAL TEST CASE 26 — VIEWER DEPENDENCY ---');
    // Scenario:
    // Grandfather (Ông Ngoại Lê Đình Cương)
    // ├── Mother (Thị Lan) -> Viewer A (Tôi)  => gọi là "ông ngoại"
    // └── Uncle/Son (Đình Hùng) -> Viewer B (Con của Cậu Hùng) => phải gọi cùng người đó là "ông nội"!
    const conCuaCauHung = await createPerson(tree1Id, {
      firstName: 'Con Cậu Hùng',
      gender: 'MALE',
      parentIds: [cauHung.id],
      birthOrder: 1,
    });

    const kViewerA = await getKinship(ownerToken, tree1Id, toi.id, ongNgoai.id);
    const kViewerB = await getKinship(ownerToken, tree1Id, conCuaCauHung.id, ongNgoai.id);

    assert(
      kViewerA.data.code === 'MATERNAL_GRANDFATHER' && kViewerA.data.label === 'ông ngoại',
      '34. Viewer A (con của Mẹ) xem Ông Ngoại → "ông ngoại"',
    );
    assert(
      kViewerB.data.code === 'PATERNAL_GRANDFATHER' && kViewerB.data.label === 'ông nội',
      '35. Viewer B (con của Cậu/Nam giới) xem cùng người đó → "ông nội" (Viewer Dependency Tuyệt Đối!)',
    );

    console.log('\n--- NHÓM 10: CRITICAL TEST CASE 27 — THỨ & BIRTH ORDER BÁC / CHÚ ---');
    // Sibling group của Cha:
    // Bác Nam (birthOrder: 1)
    // Cha Hùng (birthOrder: 2)
    // Chú Bình (birthOrder: 3)
    // Viewer = Tôi (con của Cha)
    const kBrotherA = await getKinship(ownerToken, tree1Id, toi.id, bacNam.id);
    const kBrotherB = await getKinship(ownerToken, tree1Id, toi.id, chuBinh.id);

    assert(
      kBrotherA.data.code === 'PATERNAL_OLDER_UNCLE' && kBrotherA.data.label === 'bác',
      '36. Bác Nam (thứ 1 < Cha thứ 2) → "bác" (chính xác theo birthOrder trong sibling group của Cha)',
    );
    assert(
      kBrotherB.data.code === 'PATERNAL_YOUNGER_UNCLE' && kBrotherB.data.label === 'chú',
      '37. Chú Bình (thứ 3 > Cha thứ 2) → "chú" (chính xác theo birthOrder trong sibling group của Cha)',
    );

    // Kiểm tra trường hợp TRÙNG THỨ TỰ SINH:
    // Đổi Bác Nam thành birthOrder = 2 (trùng với Cha)
    await prisma.person.update({
      where: { id: bacNam.id },
      data: { birthOrder: 2 },
    });
    const kDupUncle = await getKinship(ownerToken, tree1Id, toi.id, bacNam.id);
    assert(
      kDupUncle.data.confidence === 'AMBIGUOUS' && kDupUncle.data.label === 'bác/chú',
      '38. Khi trùng thứ tự sinh (Bác = 2, Cha = 2) → trả về AMBIGUOUS "bác/chú", không tự đoán mò',
    );

    // Khôi phục lại dữ liệu chuẩn
    await prisma.person.update({
      where: { id: bacNam.id },
      data: { birthOrder: 1 },
    });

    console.log(`\n🎉 TOÀN BỘ ${passedTests}/${totalTests} KIỂM THỬ KINSHIP ENGINE ĐÃ PASS 100%!\n`);
  } finally {
    await app.close();
    await prisma.$disconnect();
  }
}

runPhase3Audit().catch((err) => {
  console.error('Audit thất bại:', err);
  process.exit(1);
});
