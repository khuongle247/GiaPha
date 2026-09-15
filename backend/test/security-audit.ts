import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { ValidationPipe } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function runSecurityTests() {
  console.log('=== KHỞI ĐỘNG SUITE TEST BẢO MẬT PHASE A ===\n');

  const app = await NestFactory.create(AppModule, { logger: false });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(4005);
  const BASE = 'http://127.0.0.1:4005';

  const results: Record<string, 'PASS' | 'FAIL'> = {};

  try {
    // Lấy dữ liệu seed sẵn có
    const userKhuong = await prisma.user.findUniqueOrThrow({ where: { email: 'khuong@giapha.com' } });
    const userHoa = await prisma.user.findUniqueOrThrow({ where: { email: 'hoa@giapha.com' } });
    const treeA = await prisma.familyTree.findUniqueOrThrow({ where: { slug: 'le-a' } }); // PRIVATE
    const treeB = await prisma.familyTree.findUniqueOrThrow({ where: { slug: 'le-b-hai-duong' } }); // PUBLIC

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

    const tokenHoa = await login('hoa@giapha.com', 'Member@123');
    const tokenKhuong = await login('khuong@giapha.com', 'Admin@123');

    // -------------------------------------------------------------
    // TEST A: User A không thể lấy password/hash của User B
    // -------------------------------------------------------------
    console.log('--- TEST A: Chống lộ password / hash ---');
    // 1. User Hòa (USER thường) cố xem thông tin User Khương
    const resA1 = await fetch(`${BASE}/users/${userKhuong.id}`, {
      headers: { Authorization: `Bearer ${tokenHoa}` },
    });
    const dataA1 = await resA1.json();
    const testA1Pass = resA1.status === 403;

    // 2. User Khương (SUPER_ADMIN) xem thông tin User Hòa
    const resA2 = await fetch(`${BASE}/users/${userHoa.id}`, {
      headers: { Authorization: `Bearer ${tokenKhuong}` },
    });
    const dataA2 = await resA2.json();
    const testA2Pass = resA2.status === 200 && dataA2.password === undefined && dataA2.id === userHoa.id;

    // 3. User Hòa gọi /users/me
    const resA3 = await fetch(`${BASE}/users/me`, {
      headers: { Authorization: `Bearer ${tokenHoa}` },
    });
    const dataA3 = await resA3.json();
    const testA3Pass = resA3.status === 200 && dataA3.password === undefined;

    if (testA1Pass && testA2Pass && testA3Pass) {
      results['A. Password hash leak prevention'] = 'PASS';
      console.log('✅ TEST A: PASS (User A bị 403 khi query User B, Admin query không có password, /me không có password)\n');
    } else {
      results['A. Password hash leak prevention'] = 'FAIL';
      console.error('❌ TEST A: FAIL', { testA1Pass, testA2Pass, testA3Pass, dataA1, dataA2 });
    }

    // -------------------------------------------------------------
    // TEST B: Invitation Hijacking (targetEmail check)
    // -------------------------------------------------------------
    console.log('--- TEST B: Chống chiếm đoạt lời mời (Invitation Hijacking) ---');
    // Tạo user target-a và user attacker-b
    const emailTargetA = `target-a-${Date.now()}@test.com`;
    const emailAttackerB = `attacker-b-${Date.now()}@test.com`;

    await fetch(`${BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailTargetA, password: 'Password@123', fullName: 'Target A' }),
    });
    await fetch(`${BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailAttackerB, password: 'Password@123', fullName: 'Attacker B' }),
    });

    const tokenTargetA = await login(emailTargetA, 'Password@123');
    const tokenAttackerB = await login(emailAttackerB, 'Password@123');

    // Khương tạo lời mời trong Tree A dành riêng cho emailTargetA
    const resCreateInv = await fetch(`${BASE}/family-trees/${treeA.id}/invitations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenKhuong}` },
      body: JSON.stringify({ targetEmail: emailTargetA, role: 'VIEWER' }),
    });
    const invData = await resCreateInv.json();
    const inviteToken = invData.token as string;

    // Attacker B cố accept lời mời này -> Phải bị 403 Forbidden
    const resBReject = await fetch(`${BASE}/invitations/${inviteToken}/accept`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenAttackerB}` },
    });
    const dataBReject = await resBReject.json();
    const testB1Pass = resBReject.status === 403;

    // Target A accept lời mời này -> Phải thành công 201
    const resBAccept = await fetch(`${BASE}/invitations/${inviteToken}/accept`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenTargetA}` },
    });
    const dataBAccept = await resBAccept.json();
    const testB2Pass = resBAccept.status === 201;

    if (testB1Pass && testB2Pass) {
      results['B. Invitation targetEmail matching'] = 'PASS';
      console.log('✅ TEST B: PASS (Email khác bị 403, đúng email accept thành công)\n');
    } else {
      results['B. Invitation targetEmail matching'] = 'FAIL';
      console.error('❌ TEST B: FAIL', { testB1Pass, testB2Pass, dataBReject, dataBAccept });
    }

    // -------------------------------------------------------------
    // TEST C: PUBLIC tree anonymous access & mutation protection
    // -------------------------------------------------------------
    console.log('--- TEST C: Cây PUBLIC truy cập ẩn danh & bảo vệ mutation ---');
    // 1. Anonymous đọc tree-data cây PUBLIC (Tree B) -> Phải 200
    const resC1 = await fetch(`${BASE}/family-trees/${treeB.id}/relationships/tree-data`);
    const dataC1 = await resC1.json();
    const testC1Pass = resC1.status === 200 && Array.isArray(dataC1.nodes);

    // 2. Anonymous đọc persons cây PUBLIC (Tree B) -> Phải 200
    const resC2 = await fetch(`${BASE}/family-trees/${treeB.id}/persons`);
    const dataC2 = await resC2.json();
    const testC2Pass = resC2.status === 200 && Array.isArray(dataC2);

    // 3. Anonymous cố tạo Person trên cây PUBLIC -> Phải bị 401
    const resC3 = await fetch(`${BASE}/family-trees/${treeB.id}/persons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ firstName: 'Anonymous Person' }),
    });
    const testC3Pass = resC3.status === 401;

    // 4. Anonymous cố tạo Relationship trên cây PUBLIC -> Phải bị 401
    const resC4 = await fetch(`${BASE}/family-trees/${treeB.id}/relationships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'SPOUSE' }),
    });
    const testC4Pass = resC4.status === 401;

    if (testC1Pass && testC2Pass && testC3Pass && testC4Pass) {
      results['C. PUBLIC tree anonymous access & mutation guard'] = 'PASS';
      console.log('✅ TEST C: PASS (Anonymous GET tree-data 200, GET persons 200, POST persons 401, POST relationships 401)\n');
    } else {
      results['C. PUBLIC tree anonymous access & mutation guard'] = 'FAIL';
      console.error('❌ TEST C: FAIL', { testC1Pass, testC2Pass, testC3Pass, testC4Pass });
    }

    // -------------------------------------------------------------
    // TEST D: PRIVATE tree anonymous protection
    // -------------------------------------------------------------
    console.log('--- TEST D: Cây PRIVATE chặn hoàn toàn anonymous ---');
    // 1. Anonymous đọc tree-data cây PRIVATE (Tree A) -> Phải 401
    const resD1 = await fetch(`${BASE}/family-trees/${treeA.id}/relationships/tree-data`);
    const testD1Pass = resD1.status === 401;

    // 2. Anonymous đọc persons cây PRIVATE (Tree A) -> Phải 401
    const resD2 = await fetch(`${BASE}/family-trees/${treeA.id}/persons`);
    const testD2Pass = resD2.status === 401;

    // 3. Anonymous đọc info cây PRIVATE (Tree A) -> Phải 401
    const resD3 = await fetch(`${BASE}/family-trees/${treeA.id}`);
    const testD3Pass = resD3.status === 401;

    if (testD1Pass && testD2Pass && testD3Pass) {
      results['D. PRIVATE tree anonymous block'] = 'PASS';
      console.log('✅ TEST D: PASS (Anonymous truy cập cây PRIVATE đều nhận 401)\n');
    } else {
      results['D. PRIVATE tree anonymous block'] = 'FAIL';
      console.error('❌ TEST D: FAIL', { testD1Pass, testD2Pass, testD3Pass });
    }

    // -------------------------------------------------------------
    // TEST E: User Tree B không thể truy cập tài nguyên Tree A
    // -------------------------------------------------------------
    console.log('--- TEST E: Tenant Isolation (Cross-tree access) ---');
    // User Hòa (thuộc Tree B) cố truy cập dữ liệu của Tree A (PRIVATE):
    const resE1 = await fetch(`${BASE}/family-trees/${treeA.id}/persons`, {
      headers: { Authorization: `Bearer ${tokenHoa}` },
    });
    const testE1Pass = resE1.status === 403;

    const resE2 = await fetch(`${BASE}/family-trees/${treeA.id}/relationships/tree-data`, {
      headers: { Authorization: `Bearer ${tokenHoa}` },
    });
    const testE2Pass = resE2.status === 403;

    const resE3 = await fetch(`${BASE}/family-trees/${treeA.id}/invitations`, {
      headers: { Authorization: `Bearer ${tokenHoa}` },
    });
    const testE3Pass = resE3.status === 403;

    const resE4 = await fetch(`${BASE}/family-trees/${treeA.id}/persons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenHoa}` },
      body: JSON.stringify({ firstName: 'Infiltrator' }),
    });
    const testE4Pass = resE4.status === 403;

    if (testE1Pass && testE2Pass && testE3Pass && testE4Pass) {
      results['E. Cross-tree access isolation'] = 'PASS';
      console.log('✅ TEST E: PASS (User Tree B bị 403 khi truy cập/sửa đổi Tree A)\n');
    } else {
      results['E. Cross-tree access isolation'] = 'FAIL';
      console.error('❌ TEST E: FAIL', { testE1Pass, testE2Pass, testE3Pass, testE4Pass });
    }

    // -------------------------------------------------------------
    // TEST F: Token revoked / expired / already accepted -> reject
    // -------------------------------------------------------------
    console.log('--- TEST F: Token status validation (revoked/used) ---');
    // 1. Token đã được Target A accept ở Test B -> Thử accept lại -> 409 Conflict
    const resF1 = await fetch(`${BASE}/invitations/${inviteToken}/accept`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenTargetA}` },
    });
    const testF1Pass = resF1.status === 409;

    // 2. Tạo token mới rồi cancel -> thử accept token đã cancel -> 409 Conflict
    const resCreateInv2 = await fetch(`${BASE}/family-trees/${treeA.id}/invitations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenKhuong}` },
      body: JSON.stringify({ targetEmail: 'cancel-test@test.com', role: 'VIEWER' }),
    });
    const inv2Data = await resCreateInv2.json();
    await fetch(`${BASE}/family-trees/${treeA.id}/invitations/${inv2Data.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenKhuong}` },
    });
    const resF2 = await fetch(`${BASE}/invitations/${inv2Data.token}/accept`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenTargetA}` },
    });
    const testF2Pass = resF2.status === 409;

    // 3. Token ngẫu nhiên không tồn tại -> 404
    const resF3 = await fetch(`${BASE}/invitations/non-existent-uuid/accept`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenTargetA}` },
    });
    const testF3Pass = resF3.status === 404;

    if (testF1Pass && testF2Pass && testF3Pass) {
      results['F. Token expiration/revocation/reuse rejection'] = 'PASS';
      console.log('✅ TEST F: PASS (Token đã dùng 409, token đã hủy 409, token sai 404)\n');
    } else {
      results['F. Token expiration/revocation/reuse rejection'] = 'FAIL';
      console.error('❌ TEST F: FAIL', { testF1Pass, testF2Pass, testF3Pass });
    }

    // -------------------------------------------------------------
    // TEST G: Không tạo duplicate membership
    // -------------------------------------------------------------
    console.log('--- TEST G: Kiểm tra chống trùng lặp Membership ---');
    const memberCount = await prisma.familyTreeMember.count({
      where: { familyTreeId: treeA.id, user: { email: emailTargetA } },
    });
    const testGPass = memberCount === 1;

    if (testGPass) {
      results['G. Duplicate membership prevention'] = 'PASS';
      console.log('✅ TEST G: PASS (Số lượng membership của user trong tree chính xác bằng 1)\n');
    } else {
      results['G. Duplicate membership prevention'] = 'FAIL';
      console.error('❌ TEST G: FAIL: memberCount =', memberCount);
    }

    console.log('\n=========================================');
    console.log('TỔNG HỢP KẾT QUẢ TEST SECURITY PHASE A:');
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

runSecurityTests().catch((e) => {
  console.error('Lỗi khi chạy security test suite:', e);
  process.exit(1);
});
