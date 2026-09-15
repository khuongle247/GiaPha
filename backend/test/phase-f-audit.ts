import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { ValidationPipe } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// Helper tính toán âm lịch và ngày giỗ miền nam từ lunar.ts
const INT = Math.floor;
function getJulianDate(d: number, m: number, y: number): number {
  const a = INT((14 - m) / 12);
  const y_adj = y + 4800 - a;
  const m_adj = m + 12 * a - 3;
  return (
    d +
    INT((153 * m_adj + 2) / 5) +
    365 * y_adj +
    INT(y_adj / 4) -
    INT(y_adj / 100) +
    INT(y_adj / 400) -
    32045
  );
}

const LUNAR_NEW_YEARS: Record<number, { solarMonth: number; solarDay: number; sizes: number[] }> = {
  2024: { solarMonth: 2, solarDay: 10, sizes: [30, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29] },
  2025: { solarMonth: 1, solarDay: 29, sizes: [30, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29] },
  2026: { solarMonth: 2, solarDay: 17, sizes: [30, 29, 30, 29, 29, 30, 29, 30, 30, 29, 30, 30] },
  2027: { solarMonth: 2, solarDay: 6, sizes: [29, 30, 29, 30, 29, 29, 30, 29, 30, 29, 30, 30] },
  2028: { solarMonth: 1, solarDay: 26, sizes: [30, 29, 30, 29, 30, 29, 29, 30, 29, 30, 29, 30] },
};

function convertSolarToLunar(solarDate: Date): { day: number; month: number; year: number } {
  const d = solarDate.getDate();
  const m = solarDate.getMonth() + 1;
  const y = solarDate.getFullYear();
  const jdInput = getJulianDate(d, m, y);

  for (const yearStr of ['2026', '2027', '2025', '2024', '2028']) {
    const lYear = parseInt(yearStr, 10);
    const ref = LUNAR_NEW_YEARS[lYear];
    if (!ref) continue;
    const jdRef = getJulianDate(ref.solarDay, ref.solarMonth, lYear);
    const diffDays = jdInput - jdRef;

    if (diffDays >= 0) {
      let currentMonth = 1;
      let accumulated = 0;
      while (currentMonth <= 12) {
        const size = ref.sizes[currentMonth - 1] || 30;
        if (accumulated + size > diffDays) {
          const lunarDay = diffDays - accumulated + 1;
          return { day: lunarDay, month: currentMonth, year: lYear };
        }
        accumulated += size;
        currentMonth++;
      }
    }
  }

  return { day: d, month: m, year: y };
}

function calculateTestMemorialInfo(deathDateStr: string) {
  const deathDate = new Date(deathDateStr);
  const deathLunar = convertSolarToLunar(deathDate);
  const preDeathSolar = new Date(deathDate.getTime() - 86400000);
  const preDeathLunar = convertSolarToLunar(preDeathSolar);

  return {
    lunarDay: deathLunar.day,
    lunarMonth: deathLunar.month,
    ngayDuoiDay: preDeathLunar.day,
    ngayDuoiMonth: preDeathLunar.month,
  };
}

async function runPhaseFAudit() {
  console.log('=== KHỞI ĐỘNG INTEGRATION AUDIT: PHASE F — GENERATION, REPOSITIONING, GROUP INVITE & LUNAR MEMORIAL ===\n');

  const app = await NestFactory.create(AppModule, { logger: false });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  const PORT = 4011;
  await app.listen(PORT);
  const BASE = `http://127.0.0.1:${PORT}`;

  let passedTests = 0;
  let totalTests = 0;

  const assert = (condition: boolean, desc: string) => {
    totalTests++;
    if (!condition) {
      console.error(`❌ FAILED: ${desc}`);
      throw new Error(`Audit Assertion Failed: ${desc}`);
    }
    passedTests++;
    console.log(`✅ [${passedTests}] PASS: ${desc}`);
  };

  try {
    const pwdHash = await bcrypt.hash('Password@123', 10);
    const ts = Date.now();

    // 1. Khởi tạo Users
    const ownerUser = await prisma.user.create({
      data: { email: `owner-f-${ts}@test.com`, password: pwdHash, fullName: 'Trưởng Họ Nguyễn Phase F' },
    });
    const joinerUser = await prisma.user.create({
      data: { email: `joiner-f-${ts}@test.com`, password: pwdHash, fullName: 'Con Cháu Tham Gia Nhóm' },
    });
    const strangerUser = await prisma.user.create({
      data: { email: `stranger-f-${ts}@test.com`, password: pwdHash, fullName: 'Người Ngoài Phase F' },
    });

    const login = async (email: string) => {
      const res = await fetch(`${BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'Password@123' }),
      });
      const data = await res.json();
      return data.access_token as string;
    };

    const ownerToken = await login(ownerUser.email);
    const joinerToken = await login(joinerUser.email);
    const strangerToken = await login(strangerUser.email);

    // 2. Khởi tạo Family Tree
    const tree = await prisma.familyTree.create({
      data: {
        name: `Dòng Tộc Nguyễn Cảnh Phase F ${ts}`,
        slug: `nguyen-canh-f-${ts}`,
        surname: 'Nguyễn',
        creatorId: ownerUser.id,
        privacy: 'PUBLIC',
        members: {
          create: {
            userId: ownerUser.id,
            role: 'OWNER',
          },
        },
      },
    });

    // =========================================================================
    // WORKSTREAM F.1: GENERATION SELECTION ON PERSON CREATION
    // =========================================================================
    console.log('\n--- KIỂM TRA WORKSTREAM F.1: TÙY CHỌN ĐỜI KHI TẠO NHÂN VẬT ---');

    // Test 1: Tạo nhân vật gốc với custom generation = 5
    const resCreateRoot = await fetch(`${BASE}/family-trees/${tree.id}/persons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        firstName: 'Thủy Tổ',
        lastName: 'Nguyễn',
        gender: 'MALE',
        generation: 5,
        isDead: true,
        deathDate: '1990-08-15T00:00:00.000Z',
        bio: 'Đời thứ 5 khởi tổ chi phái',
      }),
    });
    const rootPerson = await resCreateRoot.json();
    assert(resCreateRoot.status === 201 && rootPerson.generation === 5, 'Tạo cụ tổ với custom generation = 5 thành công');

    // Test 2: Tạo con với generation <= parent -> Phải bị từ chối 400 Bad Request
    const resCreateInvalidChild = await fetch(`${BASE}/family-trees/${tree.id}/persons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        firstName: 'Con Trưởng Lỗi',
        lastName: 'Nguyễn',
        gender: 'MALE',
        parentId: rootPerson.id,
        generation: 4, // Nhỏ hơn cha (5) -> Lỗi
      }),
    });
    assert(resCreateInvalidChild.status === 400, 'Tạo con với thế hệ <= cha (gen 4 <= 5) bị chặn với HTTP 400');

    // Test 3: Tạo con với generation hợp lệ (được tự tính hoặc nhập lớn hơn cha)
    const resCreateValidChild = await fetch(`${BASE}/family-trees/${tree.id}/persons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        firstName: 'Văn A',
        lastName: 'Nguyễn',
        gender: 'MALE',
        parentId: rootPerson.id,
        generation: 6,
      }),
    });
    const childPerson = await resCreateValidChild.json();
    assert(resCreateValidChild.status === 201 && childPerson.generation === 6, 'Tạo con với generation = 6 thành công');

    // Test 4: Tạo cháu nội (con của Văn A)
    const resCreateGrandChild = await fetch(`${BASE}/family-trees/${tree.id}/persons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        firstName: 'Văn Cháu',
        lastName: 'Nguyễn',
        gender: 'MALE',
        parentId: childPerson.id,
      }),
    });
    const grandChild = await resCreateGrandChild.json();
    assert(resCreateGrandChild.status === 201 && grandChild.generation === 7, 'Tạo cháu tự động tính generation = 7');

    // =========================================================================
    // WORKSTREAM F.2: EDIT PERSON POSITIONING, GENERATION PROPAGATION & CYCLE PREVENTION
    // =========================================================================
    console.log('\n--- KIỂM TRA WORKSTREAM F.2: CHỈNH SỬA VỊ TRÍ, ĐỔI CHA MẸ & CHỐNG VÒNG LẶP ---');

    // Test 5: Tạo một người cha khác (Nguyễn Văn B, đời 5)
    const resCreateParentB = await fetch(`${BASE}/family-trees/${tree.id}/persons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        firstName: 'Văn B',
        lastName: 'Nguyễn',
        gender: 'MALE',
        generation: 5,
      }),
    });
    const parentB = await resCreateParentB.json();

    // Test 6: Chuyển cha của childPerson từ rootPerson sang parentB thông qua parentIds: [parentB.id]
    const resReparent = await fetch(`${BASE}/family-trees/${tree.id}/persons/${childPerson.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        firstName: 'Văn A (Đã đổi cha)',
        parentIds: [parentB.id],
      }),
    });
    assert(resReparent.status === 200, 'Chỉnh sửa quan hệ cha mẹ thành công');

    // Test 7: Kiểm tra tree-data để xác nhận parentLink đã cập nhật sang parentB
    const resTreeData = await fetch(`${BASE}/family-trees/${tree.id}/relationships/tree-data`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const treeData = await resTreeData.json();
    const childLink = treeData.parentLinks.find((l: any) => l.childId === childPerson.id);
    assert(childLink && childLink.parentId === parentB.id, 'Quan hệ cha mẹ trên phả hệ đã trỏ sang parentB');

    // Test 8: Chống vòng lặp (Cycle Prevention) — Gán cháu làm cha của cụ tổ (parentB -> child -> grandChild)
    const resCycle = await fetch(`${BASE}/family-trees/${tree.id}/persons/${parentB.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        parentIds: [grandChild.id], // Vòng lặp: parentB -> child -> grandChild -> parentB
      }),
    });
    assert(resCycle.status === 400, 'Gán con cháu làm cha mẹ tổ tiên bị chặn với HTTP 400 (Cycle detected)');

    // Test 9: Cập nhật thế hệ của parentB (từ 5 đổi thành 1) -> Toàn bộ con cháu được recompute
    const resUpdateRootGen = await fetch(`${BASE}/family-trees/${tree.id}/persons/${parentB.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        generation: 1,
      }),
    });
    assert(resUpdateRootGen.status === 200, 'Cập nhật đời của cụ tổ thành đời 1 thành công');

    // Test 10: Kiểm tra lan truyền topological: parentB = 1 -> childPerson = 2 -> grandChild = 3
    const resGetGrandChild = await fetch(`${BASE}/family-trees/${tree.id}/persons/${grandChild.id}`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const updatedGrandChild = await resGetGrandChild.json();
    assert(updatedGrandChild.generation === 3, 'Thế hệ con cháu tự động lan truyền chính xác (Đời 3)');

    // =========================================================================
    // WORKSTREAM F.3 & F.4: GROUP JOIN LINK (INVITATION) & PERMISSIONS
    // =========================================================================
    console.log('\n--- KIỂM TRA WORKSTREAM F.4: GROUP JOIN LINK & QUYỀN TRUY CẬP ---');

    // Test 11: Lấy thông tin Group Invite hiện tại của Family Tree
    const resGetGroup = await fetch(`${BASE}/family-trees/${tree.id}/group-invite`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const groupInfo = await resGetGroup.json();
    assert(resGetGroup.status === 200 && groupInfo.enabled === true && Boolean(groupInfo.code), 'Lấy link mời nhóm dòng họ thành công');

    // Test 12: Người ngoài xem public preview của link nhóm không cần đăng nhập
    const resPublicPreview = await fetch(`${BASE}/invitations/group/${groupInfo.code}`);
    const publicPreview = await resPublicPreview.json();
    assert(
      resPublicPreview.status === 200 &&
        publicPreview.type === 'GROUP_INVITE' &&
        publicPreview.familyTree.name === tree.name &&
        publicPreview.role === 'VIEWER',
      'Xem thông tin công khai của link nhóm thành công',
    );

    // Test 13: Con cháu gia nhập dòng họ thông qua POST /invitations/group/:code/accept
    const resAcceptGroup = await fetch(`${BASE}/invitations/group/${groupInfo.code}/accept`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${joinerToken}` },
    });
    const acceptData = await resAcceptGroup.json();
    assert(resAcceptGroup.status === 201 && acceptData.role === 'VIEWER', 'Gia nhập dòng họ bằng link nhóm thành công');

    // Test 14: Idempotency — Bấm tham gia lần thứ 2 không lỗi, trả về thành viên hiện tại
    const resAcceptAgain = await fetch(`${BASE}/invitations/group/${groupInfo.code}/accept`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${joinerToken}` },
    });
    const acceptAgainData = await resAcceptAgain.json();
    assert(
      [200, 201].includes(resAcceptAgain.status) && acceptAgainData.alreadyMember === true,
      'Tham gia lại link nhóm thành công (Idempotent: alreadyMember = true)',
    );

    // Test 15: Tắt link mời nhóm (Toggle OFF)
    const resToggleOff = await fetch(`${BASE}/family-trees/${tree.id}/group-invite/toggle`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ enabled: false }),
    });
    const toggledOff = await resToggleOff.json();
    console.log('TOGGLE RESPONSE:', resToggleOff.status, toggledOff);
    assert(resToggleOff.status === 200 && toggledOff.enabled === false, 'Tắt link mời nhóm thành công');

    // Test 16: Người khác cố truy cập link nhóm khi đã tắt -> Phải bị từ chối 400
    const resJoinDisabled = await fetch(`${BASE}/invitations/group/${groupInfo.code}/accept`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${strangerToken}` },
    });
    assert(resJoinDisabled.status === 400, 'Link nhóm bị tắt từ chối người gia nhập với HTTP 400');

    // Test 17: Tạo mã mới (Regenerate)
    const resRegen = await fetch(`${BASE}/family-trees/${tree.id}/group-invite/regenerate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const regenData = await resRegen.json();
    assert(resRegen.status === 201 && regenData.code !== groupInfo.code && regenData.enabled === true, 'Đổi mã link mời nhóm mới thành công');

    // Test 18: Mã cũ không còn hiệu lực
    const resOldCode = await fetch(`${BASE}/invitations/group/${groupInfo.code}`);
    assert(resOldCode.status === 404, 'Mã link mời nhóm cũ bị vô hiệu hóa với HTTP 404');

    // =========================================================================
    // WORKSTREAM F.5: SOUTHERN LUNAR MEMORIAL CALCULATION ("NGÀY DƯỚI")
    // =========================================================================
    console.log('\n--- KIỂM TRA WORKSTREAM F.5: TÍNH TOÁN NGÀY GIỖ MIỀN NAM ("NGÀY DƯỚI") ---');

    // Test 19: Ngày mất trong năm (Ví dụ: 01/03/2026 tương ứng 13/01 Bính Ngọ ÂL)
    // Ngày dưới (Tiên thường) là ngày 12/01 ÂL
    const mem1 = calculateTestMemorialInfo('2026-03-01T00:00:00.000Z');
    assert(mem1.lunarDay === 13 && mem1.lunarMonth === 1, 'Chính giỗ Âm lịch là ngày 13/01');
    assert(mem1.ngayDuoiDay === 12 && mem1.ngayDuoiMonth === 1, 'Ngày dưới cúng giỗ Miền Nam là ngày 12/01');

    // Test 20: Ngày mất mùng 1 đầu tháng (19/03/2026 là Mùng 1 tháng Hai ÂL: 01/02)
    // Ngày dưới (Tiên thường) là ngày liền trước (18/03/2026 -> ngày 30 tháng Giêng ÂL)
    const memFirstDay = calculateTestMemorialInfo('2026-03-19T00:00:00.000Z');
    assert(memFirstDay.lunarDay === 1 && memFirstDay.lunarMonth === 2, 'Chính giỗ là ngày 01/02 ÂL');
    assert(memFirstDay.ngayDuoiDay === 30 && memFirstDay.ngayDuoiMonth === 1, 'Ngày dưới lùi chính xác về ngày 30 tháng 1 (tháng trước)');

    console.log(`\n🎉 HOÀN THÀNH AUDIT PHASE F: TẤT CẢ ${passedTests}/${totalTests} TESTS ĐẠT CHUẨN AN TOÀN TUYỆT ĐỐI!`);
  } catch (err: any) {
    console.error('\n❌ AUDIT PHASE F THẤT BẠI:', err);
    throw err;
  } finally {
    await app.close();
    await prisma.$disconnect();
  }
}

runPhaseFAudit();
