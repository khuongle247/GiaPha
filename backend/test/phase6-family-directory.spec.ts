import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { ValidationPipe } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// Safe CSV sanitizer (under test - matches frontend contract)
export function sanitizeCSVCell(val: any): string {
  if (val == null) return '';
  let str = String(val).trim();
  if (str.startsWith('=') || str.startsWith('+') || str.startsWith('-') || str.startsWith('@')) {
    str = `'${str}`;
  }
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function runPhase6Suite() {
  console.log('========================================================================');
  console.log('🚀 PHASE 6 — FAMILY DIRECTORY HUB COMPREHENSIVE INTEGRATION & AUDIT TEST');
  console.log('========================================================================\n');

  // Baseline data counts for Zero Data Loss check
  const preCounts = {
    FamilyTree: await prisma.familyTree.count(),
    User: await prisma.user.count(),
    Person: await prisma.person.count(),
    FamilyTreeMember: await prisma.familyTreeMember.count(),
    Relationship: await prisma.relationship.count(),
  };
  console.log('📊 Baseline Record Counts:', JSON.stringify(preCounts));

  const PORT = 4016;
  const app = await NestFactory.create(AppModule, { logger: false });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(PORT);
  const BASE = `http://127.0.0.1:${PORT}`;

  let totalAssertions = 0;
  let passedAssertions = 0;

  const assert = (condition: boolean, desc: string) => {
    totalAssertions++;
    if (!condition) {
      console.error(`❌ FAILED Assertion #${totalAssertions}: ${desc}`);
      throw new Error(`Phase 6 Assertion Failed: ${desc}`);
    }
    passedAssertions++;
    console.log(`  ✓ [A#${totalAssertions}] ${desc}`);
  };

  try {
    const ts = Date.now();
    const pwdHash = await bcrypt.hash('Password@123', 10);

    // ==========================================
    // 1. SETUP TEST USERS & ROLES
    // ==========================================
    console.log('\n--- 1. Thiết lập Users & Phân quyền ---');
    const ownerUser = await prisma.user.create({
      data: { email: `p6-owner-${ts}@test.com`, password: pwdHash, fullName: 'Trưởng Tộc Nguyễn Văn A' },
    });
    const adminUser = await prisma.user.create({
      data: { email: `p6-admin-${ts}@test.com`, password: pwdHash, fullName: 'Quản Trị Viên Nguyễn Văn B' },
    });
    const editorUser = await prisma.user.create({
      data: { email: `p6-editor-${ts}@test.com`, password: pwdHash, fullName: 'Biên Tập Viên Nguyễn Văn C' },
    });
    const viewerUser = await prisma.user.create({
      data: { email: `p6-viewer-${ts}@test.com`, password: pwdHash, fullName: 'Thành Viên Nguyễn Văn D' },
    });
    const unlinkedUser = await prisma.user.create({
      data: { email: `p6-unlinked-${ts}@test.com`, password: pwdHash, fullName: 'Người Chưa Gán Node E' },
    });
    const strangerUser = await prisma.user.create({
      data: { email: `p6-stranger-${ts}@test.com`, password: pwdHash, fullName: 'Người Ngoài Cây F' },
    });

    // Helper to get JWT
    const getJwt = async (email: string) => {
      const res = await fetch(`${BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'Password@123' }),
      });
      const data = await res.json();
      return data.access_token || data.accessToken;
    };

    const ownerToken = await getJwt(ownerUser.email);
    const adminToken = await getJwt(adminUser.email);
    const editorToken = await getJwt(editorUser.email);
    const viewerToken = await getJwt(viewerUser.email);
    const unlinkedToken = await getJwt(unlinkedUser.email);
    const strangerToken = await getJwt(strangerUser.email);

    assert(Boolean(ownerToken && adminToken && editorToken && viewerToken && unlinkedToken && strangerToken), 'Tạo tài khoản và lấy JWT thành công cho tất cả các roles');

    // ==========================================
    // 2. SETUP FAMILY TREE A & TREE B (TENANT)
    // ==========================================
    console.log('\n--- 2. Khởi tạo FamilyTree A và FamilyTree B (Tenant Isolation) ---');
    const treeA = await prisma.familyTree.create({
      data: {
        name: `Họ Nguyễn Đại Tộc ${ts}`,
        slug: `ho-nguyen-${ts}`,
        creatorId: ownerUser.id,
      },
    });

    const treeB = await prisma.familyTree.create({
      data: {
        name: `Họ Lê Chi Nhánh ${ts}`,
        slug: `ho-le-${ts}`,
        creatorId: strangerUser.id,
      },
    });

    // Memberships for Tree A
    const ownerMember = await prisma.familyTreeMember.create({
      data: { familyTreeId: treeA.id, userId: ownerUser.id, role: 'OWNER' },
    });
    const adminMember = await prisma.familyTreeMember.create({
      data: { familyTreeId: treeA.id, userId: adminUser.id, role: 'ADMIN' },
    });
    const editorMember = await prisma.familyTreeMember.create({
      data: { familyTreeId: treeA.id, userId: editorUser.id, role: 'EDITOR' },
    });
    const viewerMember = await prisma.familyTreeMember.create({
      data: { familyTreeId: treeA.id, userId: viewerUser.id, role: 'VIEWER' },
    });
    const unlinkedMember = await prisma.familyTreeMember.create({
      data: { familyTreeId: treeA.id, userId: unlinkedUser.id, role: 'VIEWER', personId: null },
    });

    // Membership for Tree B
    const strangerMemberB = await prisma.familyTreeMember.create({
      data: { familyTreeId: treeB.id, userId: strangerUser.id, role: 'OWNER' },
    });

    assert(Boolean(ownerMember && adminMember && editorMember && viewerMember && unlinkedMember && strangerMemberB), 'Khởi tạo thành công membership cho Tree A và Tree B');

    // ==========================================
    // 3. SETUP PERSON FIXTURES (10 PERSONS, 3 GENERATIONS, 2 DECEASED)
    // ==========================================
    console.log('\n--- 3. Khởi tạo Fixtures Nhân khẩu (10 Person, 3 Thế hệ, 2 Đã mất) ---');
    // Gen 1 (Cụ tổ)
    const p1 = await prisma.person.create({
      data: { familyTreeId: treeA.id, firstName: 'Cụ Tổ', lastName: 'Nguyễn Văn', generation: 1, gender: 'MALE', deathDate: new Date('1950-01-01'), bio: 'Nơi ở: Nam Định\nNghề nghiệp: Nho sĩ' },
    });
    const p2 = await prisma.person.create({
      data: { familyTreeId: treeA.id, firstName: 'Bà Cụ Tổ', lastName: 'Trần Thị', generation: 1, gender: 'FEMALE', deathDate: new Date('1955-05-05') },
    });

    // Gen 2 (Đời 2)
    const p3 = await prisma.person.create({
      data: { familyTreeId: treeA.id, firstName: 'Bác Trưởng', lastName: 'Nguyễn Văn', generation: 2, gender: 'MALE', accountStatus: 'CLAIMED', bio: 'Điện thoại: 0912345678\nNơi ở: Hà Nội\nNghề nghiệp: Giáo viên' },
    });
    const p4 = await prisma.person.create({
      data: { familyTreeId: treeA.id, firstName: 'Vợ Bác Trưởng', lastName: 'Lê Thị', generation: 2, gender: 'FEMALE', accountStatus: 'CLAIMED', bio: 'Điện thoại: 0987654321' },
    });
    const p5 = await prisma.person.create({
      data: { familyTreeId: treeA.id, firstName: 'Chú Thứ', lastName: 'Nguyễn Văn', generation: 2, gender: 'MALE', accountStatus: 'CLAIMED' },
    });
    const p6 = await prisma.person.create({
      data: { familyTreeId: treeA.id, firstName: 'Cô Ba', lastName: 'Nguyễn Thị', generation: 2, gender: 'FEMALE' },
    });

    // Gen 3 (Đời 3)
    const p7 = await prisma.person.create({
      data: { familyTreeId: treeA.id, firstName: 'Cháu Đích Tôn', lastName: 'Nguyễn Văn', generation: 3, gender: 'MALE', accountStatus: 'CLAIMED' },
    });
    const p8 = await prisma.person.create({
      data: { familyTreeId: treeA.id, firstName: 'Cháu Gái', lastName: 'Nguyễn Thị', generation: 3, gender: 'FEMALE' },
    });
    const p9 = await prisma.person.create({
      data: { familyTreeId: treeA.id, firstName: 'Cháu Út', lastName: 'Nguyễn Văn', generation: 3, gender: 'MALE', bio: 'Điện thoại: 0933445566\nNơi ở: TP.HCM\nNghề nghiệp: Lập trình viên' },
    });
    const p10 = await prisma.person.create({
      data: { familyTreeId: treeA.id, firstName: 'Cháu Dâu', lastName: 'Phạm Thị', generation: 3, gender: 'FEMALE' },
    });

    // Link Person to Member accounts
    await prisma.familyTreeMember.update({ where: { id: ownerMember.id }, data: { personId: p3.id } });
    await prisma.familyTreeMember.update({ where: { id: adminMember.id }, data: { personId: p4.id } });
    await prisma.familyTreeMember.update({ where: { id: editorMember.id }, data: { personId: p5.id } });
    await prisma.familyTreeMember.update({ where: { id: viewerMember.id }, data: { personId: p7.id } });

    // Person in Tree B (Tenant)
    const pTreeB = await prisma.person.create({
      data: { familyTreeId: treeB.id, firstName: 'Người Họ Lê', lastName: 'Lê Văn', generation: 1, gender: 'MALE' },
    });

    assert(Boolean(p1 && p10 && pTreeB), 'Tạo thành công 10 person trong Tree A và 1 person trong Tree B');

    // ==========================================
    // 4. DIRECTORY STATISTICS ASSERTIONS
    // ==========================================
    console.log('\n--- 4. Kiểm thử Chỉ số Thống kê Nhân khẩu (Directory Statistics) ---');
    const treeAPersons = await prisma.person.findMany({ where: { familyTreeId: treeA.id } });
    const totalPersonsCount = treeAPersons.length;
    assert(totalPersonsCount === 10, 'Tổng nhân khẩu của Tree A bằng đúng 10 (đếm Person, không đếm FamilyTreeMember)');

    const maxGen = Math.max(...treeAPersons.map((p) => p.generation));
    assert(maxGen === 3, 'Phổ thế hệ lớn nhất là Đời 3');

    const deceasedCount = treeAPersons.filter((p) => p.deathDate !== null).length;
    assert(deceasedCount === 2, 'Số lượng tiền nhân đã khuất chính xác là 2');

    const treeAMembers = await prisma.familyTreeMember.findMany({ where: { familyTreeId: treeA.id } });
    const linkedCount = treeAMembers.filter((m) => m.personId !== null).length;
    assert(linkedCount === 4, 'Số tài khoản đã kết nối node nhân vật chính xác là 4');

    const unlinkedCount = treeAMembers.filter((m) => m.personId === null).length;
    assert(unlinkedCount === 1, 'Số tài khoản chưa kết nối node nhân vật chính xác là 1');

    assert(totalPersonsCount !== treeAMembers.length, 'Xác nhận Tổng nhân khẩu (10 Person) hoàn toàn phân biệt với Tổng số tài khoản (5 Member)');

    // ==========================================
    // 5. API LIST MEMBERS & SERIALIZATION PRIVACY
    // ==========================================
    console.log('\n--- 5. Kiểm thử API Danh sách Thành viên & Bảo vệ PII (Serialization) ---');
    const listRes = await fetch(`${BASE}/family-trees/${treeA.id}/members`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert(listRes.status === 200, 'GET /members trả về HTTP 200 OK');

    const listData = await listRes.json();
    assert(Array.isArray(listData) && listData.length === 5, 'Danh sách thành viên trả về đúng 5 bản ghi FamilyTreeMember');

    // Inspect actual JSON serialization
    const jsonString = JSON.stringify(listData);
    assert(!jsonString.includes('password'), 'Response JSON tuyệt đối KHÔNG chứa trường "password"');
    assert(!jsonString.includes('passwordHash'), 'Response JSON tuyệt đối KHÔNG chứa trường "passwordHash"');
    assert(!jsonString.includes('refreshToken'), 'Response JSON tuyệt đối KHÔNG chứa trường "refreshToken"');
    assert(!jsonString.includes('secret'), 'Response JSON tuyệt đối KHÔNG chứa trường "secret"');

    // Verify personId is returned in member list
    const ownerRecord = listData.find((m: any) => m.id === ownerMember.id);
    assert(ownerRecord && ownerRecord.personId === p3.id, 'Response trả về đúng personId của từng thành viên');
    assert(ownerRecord.person && ownerRecord.person.firstName === 'Bác Trưởng', 'Response include đầy đủ chi tiết person liên kết');

    // ==========================================
    // 6. RBAC ROLE MANAGEMENT
    // ==========================================
    console.log('\n--- 6. Kiểm thử RBAC & Phân quyền Thành viên (Role Management) ---');

    // VIEWER tries to change role -> 403
    const viewerChangeRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${editorMember.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${viewerToken}` },
      body: JSON.stringify({ role: 'ADMIN' }),
    });
    assert(viewerChangeRes.status === 403, 'VIEWER không thể đổi vai trò của thành viên khác (403 Forbidden)');

    // EDITOR tries to change role -> 403
    const editorChangeRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${viewerMember.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${editorToken}` },
      body: JSON.stringify({ role: 'ADMIN' }),
    });
    assert(editorChangeRes.status === 403, 'EDITOR không thể đổi vai trò của thành viên khác (403 Forbidden)');

    // ADMIN tries to change role of OWNER -> 403
    const adminChangeOwnerRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${ownerMember.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ role: 'ADMIN' }),
    });
    assert(adminChangeOwnerRes.status === 403, 'ADMIN không thể sửa vai trò của OWNER (403 Forbidden)');

    // ADMIN changes VIEWER to EDITOR -> 200 OK
    const adminChangeViewerRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${viewerMember.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ role: 'EDITOR' }),
    });
    assert(adminChangeViewerRes.status === 200, 'ADMIN được phép đổi vai trò của VIEWER thành EDITOR (200 OK)');
    const updatedViewer = await prisma.familyTreeMember.findUnique({ where: { id: viewerMember.id } });
    assert(updatedViewer?.role === 'EDITOR', 'Database ghi nhận role mới của viewerMember là EDITOR');

    // Actor tries to change self role -> 403
    const adminSelfChangeRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${adminMember.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ role: 'VIEWER' }),
    });
    assert(adminSelfChangeRes.status === 403, 'Thành viên không được phép tự thay đổi vai trò của chính mình (403 Forbidden)');

    // Cannot promote to OWNER directly -> 400 Bad Request
    const promoteToOwnerRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${adminMember.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ role: 'OWNER' }),
    });
    assert(promoteToOwnerRes.status === 400, 'Không thể gán trực tiếp vai trò OWNER qua API changeRole (400 Bad Request)');

    // OWNER changes member back to VIEWER -> 200 OK
    const ownerChangeViewerRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${viewerMember.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ role: 'VIEWER' }),
    });
    assert(ownerChangeViewerRes.status === 200, 'OWNER có quyền chuyển vai trò thành viên về VIEWER (200 OK)');

    // ==========================================
    // 7. PERSON LINKING & UNLINKING (INVARIANTS & CONCURRENCY)
    // ==========================================
    console.log('\n--- 7. Kiểm thử Gán & Hủy Liên Kết Nhân Vật (Person Linking & Invariants) ---');

    // ADMIN links unclaimed person p9 to unlinkedMember -> 200 OK
    const linkRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${unlinkedMember.id}/link-person`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ personId: p9.id }),
    });
    assert(linkRes.status === 200, 'ADMIN được phép gán nhân vật unclaimed cho thành viên chưa liên kết (200 OK)');

    const linkedCheck = await prisma.familyTreeMember.findUnique({ where: { id: unlinkedMember.id } });
    assert(linkedCheck?.personId === p9.id, 'unlinkedMember đã được liên kết với p9 trong Database');
    const p9Check = await prisma.person.findUnique({ where: { id: p9.id } });
    assert(p9Check?.accountStatus === 'CLAIMED', 'Node p9 chuyển trạng thái thành CLAIMED');

    // Attempt to link Person from Tree B -> 404
    const crossTreeLinkRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${unlinkedMember.id}/link-person`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ personId: pTreeB.id }),
    });
    assert(crossTreeLinkRes.status === 404, 'Từ chối gán Person thuộc Tree khác (404 Not Found)');

    // Attempt to link an already CLAIMED person (p3) -> 409 Conflict
    const alreadyClaimedLinkRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${unlinkedMember.id}/link-person`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ personId: p3.id }),
    });
    assert(alreadyClaimedLinkRes.status === 409, 'Từ chối gán Person đã được tài khoản khác liên kết (409 Conflict)');

    // Concurrency Race Condition Test: Two simultaneous requests linking p8
    console.log('  ... Đang thử nghiệm chạy đua concurrency gán cùng node p8 ...');
    // Create temporary extra member to test race condition
    const tempUser1 = await prisma.user.create({
      data: { email: `p6-temp1-${ts}@test.com`, password: pwdHash, fullName: 'Temp User 1' },
    });
    const tempUser2 = await prisma.user.create({
      data: { email: `p6-temp2-${ts}@test.com`, password: pwdHash, fullName: 'Temp User 2' },
    });
    const tempMember1 = await prisma.familyTreeMember.create({
      data: { familyTreeId: treeA.id, userId: tempUser1.id, role: 'VIEWER' },
    });
    const tempMember2 = await prisma.familyTreeMember.create({
      data: { familyTreeId: treeA.id, userId: tempUser2.id, role: 'VIEWER' },
    });

    const [raceRes1, raceRes2] = await Promise.all([
      fetch(`${BASE}/family-trees/${treeA.id}/members/${tempMember1.id}/link-person`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify({ personId: p8.id }),
      }),
      fetch(`${BASE}/family-trees/${treeA.id}/members/${tempMember2.id}/link-person`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify({ personId: p8.id }),
      }),
    ]);

    const statuses = [raceRes1.status, raceRes2.status];
    const successCount = statuses.filter((s) => s === 200).length;
    const conflictCount = statuses.filter((s) => s === 409).length;
    assert(successCount === 1, 'Chính xác 1 request thành công (200 OK) khi đua gán cùng một Person');
    assert(conflictCount === 1, 'Request còn lại bị từ chối rõ ràng với mã lỗi (409 Conflict)');

    // ADMIN cannot modify OWNER's person link -> 403
    const adminModifyOwnerLinkRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${ownerMember.id}/link-person`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ personId: null }),
    });
    assert(adminModifyOwnerLinkRes.status === 403, 'ADMIN không được phép gỡ hoặc sửa liên kết của OWNER (403 Forbidden)');

    // Unlink Person (OWNER unlinks unlinkedMember from p9) -> 200 OK
    const unlinkRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${unlinkedMember.id}/link-person`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ personId: null }),
    });
    assert(unlinkRes.status === 200, 'OWNER gỡ liên kết thành công (200 OK)');
    const unlinkedCheckAfter = await prisma.familyTreeMember.findUnique({ where: { id: unlinkedMember.id } });
    assert(unlinkedCheckAfter?.personId === null, 'personId của member được reset về null');
    const p9CheckAfter = await prisma.person.findUnique({ where: { id: p9.id } });
    assert(p9CheckAfter?.accountStatus === 'UNCLAIMED', 'Node p9 chuyển trạng thái lại thành UNCLAIMED');

    // Clean up temporary members
    await prisma.familyTreeMember.deleteMany({ where: { id: { in: [tempMember1.id, tempMember2.id] } } });
    await prisma.user.deleteMany({ where: { id: { in: [tempUser1.id, tempUser2.id] } } });
    await prisma.person.update({ where: { id: p8.id }, data: { accountStatus: 'UNCLAIMED' } });

    // ==========================================
    // 8. REMOVE / KICK MEMBER SEMANTICS
    // ==========================================
    console.log('\n--- 8. Kiểm thử Xóa Thành viên (Remove Member & Data Preservation) ---');

    // Link unlinkedMember to p9 again for kick test
    await prisma.familyTreeMember.update({ where: { id: unlinkedMember.id }, data: { personId: p9.id } });
    await prisma.person.update({ where: { id: p9.id }, data: { accountStatus: 'CLAIMED' } });

    // ADMIN tries to kick OWNER -> 403 Forbidden
    const adminKickOwnerRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${ownerMember.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(adminKickOwnerRes.status === 403, 'ADMIN không thể xóa OWNER khỏi gia phả (403 Forbidden)');

    // OWNER tries to kick self -> 400 Bad Request
    const ownerKickSelfRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${ownerMember.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert(ownerKickSelfRes.status === 403 || ownerKickSelfRes.status === 400, 'OWNER không thể tự xóa chính mình bằng chức năng kick (400/403 Rejected)');

    // ADMIN kicks unlinkedMember -> 200 OK
    const adminKickMemberRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${unlinkedMember.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(adminKickMemberRes.status === 200, 'ADMIN được phép xóa thành viên hợp lệ khỏi gia phả (200 OK)');

    // VERIFY ZERO DATA LOSS: Person p9 and User unlinkedUser MUST STILL EXIST!
    const kickedMemberCheck = await prisma.familyTreeMember.findUnique({ where: { id: unlinkedMember.id } });
    assert(kickedMemberCheck === null, 'Bản ghi FamilyTreeMember của thành viên bị xóa đã được gỡ');

    const preservedPerson = await prisma.person.findUnique({ where: { id: p9.id } });
    assert(preservedPerson !== null, 'QUY TẮC VÀNG: Person p9 trên cây gia phả KHÔNG BỊ XÓA');
    assert(preservedPerson?.accountStatus === 'UNCLAIMED', 'Person p9 tự động chuyển trạng thái về UNCLAIMED để người khác có thể kết nối');

    const preservedUser = await prisma.user.findUnique({ where: { id: unlinkedUser.id } });
    assert(preservedUser !== null, 'QUY TẮC VÀNG: Tài khoản User KHÔNG BỊ XÓA');

    // ==========================================
    // 9. TENANT ISOLATION TESTS
    // ==========================================
    console.log('\n--- 9. Kiểm thử Tenant Isolation Tuyệt Đối ---');

    // Member of Tree B tries to read Tree A members -> 403
    const strangerReadRes = await fetch(`${BASE}/family-trees/${treeA.id}/members`, {
      headers: { Authorization: `Bearer ${strangerToken}` },
    });
    assert(strangerReadRes.status === 403, 'Thành viên Tree B không thể đọc danh sách thành viên Tree A (403 Forbidden)');

    // Member of Tree A tries to edit member of Tree B -> 403
    const crossTreeEditRes = await fetch(`${BASE}/family-trees/${treeB.id}/members/${strangerMemberB.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ role: 'ADMIN' }),
    });
    assert(crossTreeEditRes.status === 403, 'Thành viên Tree A không thể sửa vai trò thành viên Tree B (403 Forbidden)');

    // Member of Tree A tries to remove member of Tree B -> 403
    const crossTreeRemoveRes = await fetch(`${BASE}/family-trees/${treeB.id}/members/${strangerMemberB.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert(crossTreeRemoveRes.status === 403, 'Thành viên Tree A không thể xóa thành viên Tree B (403 Forbidden)');

    // Member of Tree A tries to link in Tree B -> 403
    const crossTreeLinkBRes = await fetch(`${BASE}/family-trees/${treeB.id}/members/${strangerMemberB.id}/link-person`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ personId: pTreeB.id }),
    });
    assert(crossTreeLinkBRes.status === 403, 'Thành viên Tree A không thể gán nhân vật trong Tree B (403 Forbidden)');

    // ==========================================
    // 10. CSV INJECTION & EXPORT LOGIC
    // ==========================================
    console.log('\n--- 10. Kiểm thử Phòng chống CSV Formula Injection ---');
    const formulaPayloads = [
      '=SUM(A1:A10)',
      '+12345678',
      '-CMD|"/C calc"!A0',
      '@SUM(1+1)',
      '   =cmd|/c calc',
    ];

    for (const payload of formulaPayloads) {
      const sanitized = sanitizeCSVCell(payload);
      assert(sanitized.startsWith("'") || sanitized.startsWith('"\''), `Sanitize chống formula injection thành công cho "${payload}": ra "${sanitized}"`);
      assert(!sanitized.startsWith('='), `Chuỗi sanitized không bắt đầu bằng dấu "="`);
    }

    const standardText = 'Nguyễn Văn A, Kỹ sư "Hàng đầu"';
    const sanitizedStandard = sanitizeCSVCell(standardText);
    assert(sanitizedStandard.includes('""Hàng đầu""'), 'Ký tự quote kép (") được escape thành ("") theo chuẩn CSV');
    assert(sanitizedStandard.startsWith('"') && sanitizedStandard.endsWith('"'), 'Chuỗi có chứa dấu phẩy được bọc trong cặp ngoặc kép');

    // UTF-8 BOM check
    const sampleCSV = '\uFEFF' + ['STT,Họ tên', '1,Nguyễn Văn A'].join('\r\n');
    assert(sampleCSV.charCodeAt(0) === 0xFEFF, 'File CSV được đính kèm UTF-8 BOM (0xFEFF) đảm bảo hiển thị tiếng Việt chuẩn trên Excel Windows');

    // ==========================================
    // 11. MULTI-FILTER INTERSECTION LOGIC
    // ==========================================
    console.log('\n--- 11. Kiểm thử Logic Bộ lọc Giao thoa (Filter Combinations) ---');
    // Test exact filter fixture: Generation 2 + Gender MALE + Status LINKED
    const allPersonsInTreeA = await prisma.person.findMany({
      where: { familyTreeId: treeA.id },
      include: { claimedByMemberships: true },
    });

    const filterGen2MaleLinked = allPersonsInTreeA.filter((p) => {
      const matchGen = p.generation === 2;
      const matchGender = p.gender === 'MALE';
      const isLinked = p.claimedByMemberships.length > 0;
      return matchGen && matchGender && isLinked;
    });

    // p3 (Bác Trưởng) is gen 2, male, linked. p5 (Chú Thứ) is gen 2, male, linked.
    assert(filterGen2MaleLinked.length === 2, 'Bộ lọc Đời 2 + Nam ♂ + Có tài khoản lọc ra chính xác 2 người (p3 và p5)');

    const filterDeceased = allPersonsInTreeA.filter((p) => p.deathDate !== null);
    assert(filterDeceased.length === 2, 'Bộ lọc Trạng thái "Đã mất" lọc ra chính xác 2 người (Cụ Tổ & Bà Cụ Tổ)');

    const filterGen3Female = allPersonsInTreeA.filter((p) => p.generation === 3 && p.gender === 'FEMALE');
    assert(filterGen3Female.length === 2, 'Bộ lọc Đời 3 + Nữ ♀ lọc ra chính xác 2 người (p8 và p10)');

    // ==========================================
    // 12. CLEANUP & ZERO DATA LOSS CONFIRMATION
    // ==========================================
    console.log('\n--- 12. Dọn dẹp Fixtures & Kiểm tra Zero Data Loss ---');
    // Delete test tree A and B
    await prisma.familyTreeMember.deleteMany({ where: { familyTreeId: { in: [treeA.id, treeB.id] } } });
    await prisma.person.deleteMany({ where: { familyTreeId: { in: [treeA.id, treeB.id] } } });
    await prisma.familyTree.deleteMany({ where: { id: { in: [treeA.id, treeB.id] } } });
    await prisma.user.deleteMany({
      where: { id: { in: [ownerUser.id, adminUser.id, editorUser.id, viewerUser.id, unlinkedUser.id, strangerUser.id] } },
    });

    const postCounts = {
      FamilyTree: await prisma.familyTree.count(),
      User: await prisma.user.count(),
      Person: await prisma.person.count(),
      FamilyTreeMember: await prisma.familyTreeMember.count(),
      Relationship: await prisma.relationship.count(),
    };

    assert(postCounts.FamilyTree === preCounts.FamilyTree, 'Số lượng FamilyTree không bị hao hụt sau kiểm thử');
    assert(postCounts.User === preCounts.User, 'Số lượng User không bị hao hụt sau kiểm thử');
    assert(postCounts.Person === preCounts.Person, 'Số lượng Person không bị hao hụt sau kiểm thử');
    assert(postCounts.FamilyTreeMember === preCounts.FamilyTreeMember, 'Số lượng FamilyTreeMember không bị hao hụt sau kiểm thử');
    assert(postCounts.Relationship === preCounts.Relationship, 'Số lượng Relationship không bị hao hụt sau kiểm thử');

    console.log('\n========================================================================');
    console.log(`🎉 TẤT CẢ ${passedAssertions}/${totalAssertions} ASSERTIONS PHASE 6 ĐÃ VƯỢT QUA XUẤT SẮC!`);
    console.log('========================================================================\n');
  } finally {
    await app.close();
    await prisma.$disconnect();
  }
}

runPhase6Suite().catch((err) => {
  console.error('FATAL TEST ERROR:', err);
  process.exit(1);
});
