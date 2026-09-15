import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { ValidationPipe } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { RelationshipPathFinder } from '../src/modules/kinship/graph/relationship-path-finder';

const prisma = new PrismaClient();

async function runPhase31Audit() {
  console.log('=== KHỞI ĐỘNG INTEGRATION AUDIT: PHASE 3.1 — CRITICAL VERIFICATION ===\n');

  const app = await NestFactory.create(AppModule, { logger: false });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  const PORT = 4017;
  await app.listen(PORT);
  const BASE = `http://127.0.0.1:${PORT}`;

  let passedTests = 0;
  let totalTests = 0;

  const assert = (condition: boolean, desc: string) => {
    totalTests++;
    if (!condition) {
      console.error(`❌ FAILED: ${desc}`);
      throw new Error(`Phase 3.1 Assertion Failed: ${desc}`);
    }
    passedTests++;
    console.log(`✅ [${passedTests}] PASS: ${desc}`);
  };

  try {
    const pwdHash = await bcrypt.hash('Password@123', 10);
    const ts = Date.now();

    const owner = await prisma.user.create({
      data: { email: `audit31-${ts}@test.com`, password: pwdHash, fullName: 'Audit 3.1 User' },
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

    const token = await login(owner.email);

    // Tạo Tree kiểm thử
    const treeRes = await fetch(`${BASE}/family-trees`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name: `Gia Phả Audit 3.1 ${ts}` }),
    });
    const tree = await treeRes.json();
    const treeId = tree.id;

    // Helper tạo Person
    const createPerson = async (data: {
      firstName: string;
      gender?: 'MALE' | 'FEMALE';
      birthOrder?: number | null;
      parentIds?: string[];
      spouseId?: string;
    }) => {
      const res = await fetch(`${BASE}/family-trees/${treeId}/persons`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      });
      return await res.json();
    };

    // Helper query Kinship
    const getKinship = async (viewerId: string, targetId: string) => {
      const res = await fetch(`${BASE}/family-trees/${treeId}/persons/${viewerId}/kinship/${targetId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return { status: res.status, data: await res.json() };
    };

    // =========================================================================
    // SECTION 1: VERIFY SHORTEST PATH BEHAVIOR (findShortestPaths)
    // =========================================================================
    console.log('--- SECTION 1: VERIFY SHORTEST PATH BEHAVIOR ---');
    const pathFinder = app.get(RelationshipPathFinder);
    // Tạo cấu trúc đồ thị diamond:
    // Viewer -> P1 -> Target (length 2)
    // Viewer -> P2 -> Target (length 2)
    const spViewer = await createPerson({ firstName: 'SP_Viewer', gender: 'MALE' });
    const spP1 = await createPerson({ firstName: 'SP_P1', gender: 'MALE' });
    const spP2 = await createPerson({ firstName: 'SP_P2', gender: 'FEMALE' });
    const spTarget = await createPerson({ firstName: 'SP_Target', gender: 'MALE' });

    // Link PARENT_CHILD: spP1 và spP2 là cha/mẹ của spViewer
    await prisma.relationship.createMany({
      data: [
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: spP1.id, childId: spViewer.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: spP2.id, childId: spViewer.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: spTarget.id, childId: spP1.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: spTarget.id, childId: spP2.id },
      ],
    });

    const graph1 = await pathFinder.loadGraph(treeId);
    const shortestPaths = graph1.findShortestPaths(spViewer.id, spTarget.id, 6);
    assert(
      shortestPaths.length === 2,
      `1. findShortestPaths thu thập ĐẦY ĐỦ cả 2 shortest paths (length = ${shortestPaths.length})`,
    );
    assert(
      shortestPaths[0].pathPersons.some((p) => p.id === spP1.id) &&
        shortestPaths[1].pathPersons.some((p) => p.id === spP2.id),
      '2. Cả 2 shortest paths đi qua 2 nhánh độc lập (P1 và P2) đều được giữ lại',
    );

    // =========================================================================
    // SECTION 2: VERIFY PATH CONFLICT (Viewer -> P_A -> Target vs Viewer -> P_B -> Target)
    // =========================================================================
    console.log('\n--- SECTION 2: VERIFY PATH CONFLICT ---');
    // Trường hợp 2.1: Hai path tạo ra kinship KHÁC NHAU
    // P1 là MALE (Cha) -> Target là "ông nội"
    // P2 là FEMALE (Mẹ) -> Target là "ông ngoại"
    // => Kết quả bắt buộc: AMBIGUOUS (không được chọn bừa parent đầu tiên)
    const kConflict = await getKinship(spViewer.id, spTarget.id);
    assert(
      kConflict.status === 200 && kConflict.data.confidence === 'AMBIGUOUS',
      `3. Hai paths tạo ra kinship khác nhau ("ông nội" vs "ông ngoại") → confidence = AMBIGUOUS (code: ${kConflict.data.code})`,
    );
    assert(
      kConflict.data.label === 'ông/bà',
      `4. Hai paths khác nhau trả về nhãn bao quát ("ông/bà"), không tự tiện kết luận một nhánh`,
    );

    // Trường hợp 2.2: Hai path tạo ra CÙNG kinship (EXACT nếu graph đủ chắc chắn)
    // Tạo Viewer 2 có 2 cha đều là MALE (e.g. cha ruột + cha nuôi) và Target là cha của cả 2
    const spV2 = await createPerson({ firstName: 'SP_V2', gender: 'MALE' });
    const spFatherA = await createPerson({ firstName: 'SP_FatherA', gender: 'MALE' });
    const spFatherB = await createPerson({ firstName: 'SP_FatherB', gender: 'MALE' });
    const spCommonGrandpa = await createPerson({ firstName: 'SP_CommonGrandpa', gender: 'MALE' });

    await prisma.relationship.createMany({
      data: [
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: spFatherA.id, childId: spV2.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: spFatherB.id, childId: spV2.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: spCommonGrandpa.id, childId: spFatherA.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: spCommonGrandpa.id, childId: spFatherB.id },
      ],
    });

    const kSame = await getKinship(spV2.id, spCommonGrandpa.id);
    assert(
      kSame.status === 200 && kSame.data.code === 'PATERNAL_GRANDFATHER' && kSame.data.label === 'ông nội',
      '5. Hai paths tạo ra cùng kinship (đều là nhánh Cha) → EXACT "ông nội"',
    );

    // =========================================================================
    // SECTION 3: VERIFY MULTIPLE PARENTS (3 PARENT_CHILD relationships)
    // =========================================================================
    console.log('\n--- SECTION 3: VERIFY MULTIPLE PARENTS (3 PARENTS) ---');
    const multiPChild = await createPerson({ firstName: 'Con 3 Cha Mẹ', gender: 'MALE' });
    const multiP1 = await createPerson({ firstName: 'Parent 1 (Cha)', gender: 'MALE', birthOrder: 2 });
    const multiP2 = await createPerson({ firstName: 'Parent 2 (Mẹ)', gender: 'FEMALE' });
    const multiP3 = await createPerson({ firstName: 'Parent 3 (Cha Nuôi)', gender: 'MALE', birthOrder: 5 });

    // Tạo target là Sibling của P1 (Cha) và P2 (Mẹ) -> Xung đột quan hệ (Bác vs Cậu)
    const multiTarget = await createPerson({ firstName: 'Bác kiêm Cậu', gender: 'MALE', birthOrder: 1 });
    const sharedGrandparent = await createPerson({ firstName: 'Cụ Chung', gender: 'MALE' });

    await prisma.relationship.createMany({
      data: [
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: multiP1.id, childId: multiPChild.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: multiP2.id, childId: multiPChild.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: multiP3.id, childId: multiPChild.id },
        // P1, P2, multiTarget cùng là con của sharedGrandparent
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: sharedGrandparent.id, childId: multiP1.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: sharedGrandparent.id, childId: multiP2.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: sharedGrandparent.id, childId: multiTarget.id },
      ],
    });

    const kMulti = await getKinship(multiPChild.id, multiTarget.id);
    assert(kMulti.status === 200, '6. Person có 3 cha mẹ: không crash, không văng 500');
    assert(
      kMulti.data.confidence === 'AMBIGUOUS',
      `7. Target reachable qua nhiều nhánh cha mẹ với cách xưng hô mâu thuẫn → AMBIGUOUS (code: ${kMulti.data.code})`,
    );
    assert(
      kMulti.data.code !== 'PATERNAL_OLDER_UNCLE' && kMulti.data.code !== 'MATERNAL_UNCLE',
      '8. Không silently chọn parent đầu tiên, giữ cờ AMBIGUOUS chuẩn mực',
    );

    // =========================================================================
    // SECTION 4: VERIFY BIRTH ORDER FOR UNCLE/AUNT (CASES A - E)
    // =========================================================================
    console.log('\n--- SECTION 4: VERIFY BIRTH ORDER FOR UNCLE/AUNT (CASES A - E) ---');
    const grandFather = await createPerson({ firstName: 'Ông Cụ', gender: 'MALE' });

    // Case A: Sibling A = 1, Parent = 2 -> A -> bác
    const fatherCaseA = await createPerson({ firstName: 'Cha Case A', gender: 'MALE', birthOrder: 2 });
    const uncleCaseA = await createPerson({ firstName: 'Bác Case A', gender: 'MALE', birthOrder: 1 });
    const viewerCaseA = await createPerson({ firstName: 'Con Case A', gender: 'MALE' });

    await prisma.relationship.createMany({
      data: [
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: grandFather.id, childId: fatherCaseA.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: grandFather.id, childId: uncleCaseA.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: fatherCaseA.id, childId: viewerCaseA.id },
      ],
    });

    const kCaseA = await getKinship(viewerCaseA.id, uncleCaseA.id);
    assert(
      kCaseA.status === 200 && kCaseA.data.code === 'PATERNAL_OLDER_UNCLE' && kCaseA.data.label === 'bác',
      '9. Case A: Sibling A = 1, Parent = 2 → "bác" (EXACT)',
    );

    // Case B: Parent = 2, Sibling B = 3 -> B -> chú
    const uncleCaseB = await createPerson({ firstName: 'Chú Case B', gender: 'MALE', birthOrder: 3 });
    await prisma.relationship.create({
      data: { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: grandFather.id, childId: uncleCaseB.id },
    });
    const kCaseB = await getKinship(viewerCaseA.id, uncleCaseB.id);
    assert(
      kCaseB.status === 200 && kCaseB.data.code === 'PATERNAL_YOUNGER_UNCLE' && kCaseB.data.label === 'chú',
      '10. Case B: Parent = 2, Sibling B = 3 → "chú" (EXACT)',
    );

    // Case C: Sibling = 2, Parent = 2 -> AMBIGUOUS
    const uncleCaseC = await createPerson({ firstName: 'Bác/Chú Case C', gender: 'MALE', birthOrder: 2 });
    await prisma.relationship.create({
      data: { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: grandFather.id, childId: uncleCaseC.id },
    });
    const kCaseC = await getKinship(viewerCaseA.id, uncleCaseC.id);
    assert(
      kCaseC.status === 200 && kCaseC.data.confidence === 'AMBIGUOUS' && kCaseC.data.label === 'bác/chú',
      '11. Case C: Sibling = 2, Parent = 2 → AMBIGUOUS "bác/chú"',
    );

    // Case D: Sibling = null, Parent = 2 -> AMBIGUOUS / PARTIAL (KHÔNG được kết luận bác hoặc chú)
    const uncleCaseD = await createPerson({ firstName: 'Bác/Chú Case D', gender: 'MALE', birthOrder: null });
    await prisma.relationship.create({
      data: { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: grandFather.id, childId: uncleCaseD.id },
    });
    const kCaseD = await getKinship(viewerCaseA.id, uncleCaseD.id);
    assert(
      kCaseD.status === 200 &&
        kCaseD.data.confidence === 'AMBIGUOUS' &&
        kCaseD.data.label === 'bác/chú' &&
        kCaseD.data.label !== 'bác' &&
        kCaseD.data.label !== 'chú',
      '12. Case D: Sibling = null, Parent = 2 → AMBIGUOUS "bác/chú" (KHÔNG kết luận bác hay chú)',
    );

    // Case E: Sibling = 1, Parent = null -> AMBIGUOUS / PARTIAL (KHÔNG được kết luận bác hoặc chú)
    const fatherCaseE = await createPerson({ firstName: 'Cha Case E', gender: 'MALE', birthOrder: null });
    const uncleCaseE = await createPerson({ firstName: 'Bác/Chú Case E', gender: 'MALE', birthOrder: 1 });
    const viewerCaseE = await createPerson({ firstName: 'Con Case E', gender: 'MALE' });

    await prisma.relationship.createMany({
      data: [
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: grandFather.id, childId: fatherCaseE.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: grandFather.id, childId: uncleCaseE.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: fatherCaseE.id, childId: viewerCaseE.id },
      ],
    });

    const kCaseE = await getKinship(viewerCaseE.id, uncleCaseE.id);
    assert(
      kCaseE.status === 200 &&
        kCaseE.data.confidence === 'AMBIGUOUS' &&
        kCaseE.data.label === 'bác/chú' &&
        kCaseE.data.label !== 'bác' &&
        kCaseE.data.label !== 'chú',
      '13. Case E: Sibling = 1, Parent = null → AMBIGUOUS "bác/chú" (KHÔNG kết luận bác hay chú)',
    );

    // =========================================================================
    // SECTION 5: VERIFY RULE PRECEDENCE
    // =========================================================================
    console.log('\n--- SECTION 5: VERIFY RULE PRECEDENCE ---');
    // Kiểm tra Rule Engine: Specific relationship > Generic graph distance
    // Ví dụ: Target là CHA của Viewer (khoảng cách BFS = 1).
    // Rule Engine phải trả về "FATHER" ("cha", EXACT), không trả về generic "Họ hàng cách 1 bậc"
    const kPrecedence = await getKinship(viewerCaseA.id, fatherCaseA.id);
    assert(
      kPrecedence.data.code === 'FATHER' && kPrecedence.data.label === 'cha',
      '14. Rule Precedence: Quan hệ cụ thể (Cha) ghi đè khoảng cách BFS generic',
    );

    // =========================================================================
    // SECTION 6: VERIFY VIEWER DEPENDENCY & CACHE KEYING
    // =========================================================================
    console.log('\n--- SECTION 6: VERIFY VIEWER DEPENDENCY ---');
    // Grandparent -> Mother -> Viewer A (gọi là "ông ngoại")
    // Grandparent -> Uncle (Male) -> Viewer B (gọi là "ông nội")
    const gpCommon = await createPerson({ firstName: 'Cụ Tổ Lương', gender: 'MALE' });
    const motherA = await createPerson({ firstName: 'Mẹ Lan', gender: 'FEMALE' });
    const uncleB = await createPerson({ firstName: 'Cậu Dũng', gender: 'MALE' });
    const viewerA = await createPerson({ firstName: 'Cháu Ngoại A', gender: 'MALE' });
    const viewerB = await createPerson({ firstName: 'Cháu Nội B', gender: 'MALE' });

    await prisma.relationship.createMany({
      data: [
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: gpCommon.id, childId: motherA.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: gpCommon.id, childId: uncleB.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: motherA.id, childId: viewerA.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: uncleB.id, childId: viewerB.id },
      ],
    });

    const resViewerA = await getKinship(viewerA.id, gpCommon.id);
    const resViewerB = await getKinship(viewerB.id, gpCommon.id);

    assert(
      resViewerA.data.code === 'MATERNAL_GRANDFATHER' && resViewerA.data.label === 'ông ngoại',
      '15. Viewer A xem cùng Target → "ông ngoại"',
    );
    assert(
      resViewerB.data.code === 'PATERNAL_GRANDFATHER' && resViewerB.data.label === 'ông nội',
      '16. Viewer B xem cùng Target → "ông nội" (Không bị dính cache theo targetId)',
    );

    // =========================================================================
    // SECTION 7: VERIFY UNKNOWN
    // =========================================================================
    console.log('\n--- SECTION 7: VERIFY UNKNOWN ---');
    // Hai node hoàn toàn không có cạnh liên kết nhưng trong cùng FamilyTree
    const isolatedViewer = await createPerson({ firstName: 'Người Độc Lập 1', gender: 'MALE' });
    const isolatedTarget = await createPerson({ firstName: 'Người Độc Lập 2', gender: 'FEMALE' });

    const resUnknown = await getKinship(isolatedViewer.id, isolatedTarget.id);
    assert(
      resUnknown.status === 200 &&
        resUnknown.data.code === 'UNKNOWN' &&
        resUnknown.data.label === 'Chưa xác định' &&
        resUnknown.data.confidence === 'UNKNOWN',
      '17. Hai người không có đường đi huyết thống trong cùng cây → UNKNOWN (không suy diễn "họ hàng")',
    );

    // =========================================================================
    // SECTION 8: VERIFY CYCLE SAFETY
    // =========================================================================
    console.log('\n--- SECTION 8: VERIFY CYCLE SAFETY ---');
    // Tạo chu trình dị tật: Node1 -> Node2 -> Node3 -> Node1
    const c1 = await createPerson({ firstName: 'Cycle 1' });
    const c2 = await createPerson({ firstName: 'Cycle 2' });
    const c3 = await createPerson({ firstName: 'Cycle 3' });

    await prisma.relationship.createMany({
      data: [
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: c1.id, childId: c2.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: c2.id, childId: c3.id },
        { familyTreeId: treeId, type: 'PARENT_CHILD', parentId: c3.id, childId: c1.id },
      ],
    });

    const startCycle = Date.now();
    const resCycle = await getKinship(c1.id, c3.id);
    const duration = Date.now() - startCycle;

    assert(resCycle.status === 200, '18. Chu trình khép kín: Request kết thúc thành công với HTTP 200');
    assert(duration < 2000, `19. Không bị treo infinite loop, phản hồi trong ${duration}ms`);

    // =========================================================================
    // SECTION 9: VERIFY PERFORMANCE (loadGraph bounded queries)
    // =========================================================================
    console.log('\n--- SECTION 9: VERIFY PERFORMANCE ---');
    // Đo thời gian loadGraph trên đồ thị hiện tại
    const t0 = Date.now();
    const gPerf = await pathFinder.loadGraph(treeId);
    const loadTime = Date.now() - t0;
    assert(gPerf.personMap.size > 15, '20. loadGraph nạp toàn bộ nhân vật vào memory map');
    assert(loadTime < 500, `21. loadGraph hoàn thành cực nhanh (${loadTime}ms) qua 2 bounded queries duy nhất`);

    console.log(`\n🎉 TOÀN BỘ ${passedTests}/${totalTests} KIỂM THỬ AUDIT PHASE 3.1 ĐÃ PASS 100%!`);
  } finally {
    await app.close();
  }
}

runPhase31Audit()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Audit Phase 3.1 thất bại:', err);
    process.exit(1);
  });
