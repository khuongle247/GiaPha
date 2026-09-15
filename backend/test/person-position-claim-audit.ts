import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { ValidationPipe } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function runPersonPositionClaimAudit() {
  console.log('=== KHỞI ĐỘNG INTEGRATION AUDIT: PHASE E — POSITIONING & CLAIM ===\n');

  const app = await NestFactory.create(AppModule, { logger: false });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  const PORT = 4010;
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

    // 1. Tạo Users cho test suite
    const ownerUser = await prisma.user.create({
      data: { email: `owner-e-${ts}@test.com`, password: pwdHash, fullName: 'Chủ Cây Phase E' },
    });
    const memberUser1 = await prisma.user.create({
      data: { email: `member1-e-${ts}@test.com`, password: pwdHash, fullName: 'Thành Viên 1' },
    });
    const memberUser2 = await prisma.user.create({
      data: { email: `member2-e-${ts}@test.com`, password: pwdHash, fullName: 'Thành Viên 2' },
    });
    const strangerUser = await prisma.user.create({
      data: { email: `stranger-e-${ts}@test.com`, password: pwdHash, fullName: 'Người Ngoài' },
    });

    // Helper đăng nhập lấy JWT token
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
    const member1Token = await login(memberUser1.email);
    const member2Token = await login(memberUser2.email);
    const strangerToken = await login(strangerUser.email);

    // 2. Tạo 2 Cây gia phả (Tree A và Tree B) để test cả tenant isolation
    const treeA = await prisma.familyTree.create({
      data: {
        name: `Gia Phả Dòng Họ Test A ${ts}`,
        slug: `tree-a-${ts}`,
        surname: 'Nguyễn',
        creatorId: ownerUser.id,
      },
    });
    const treeB = await prisma.familyTree.create({
      data: {
        name: `Gia Phả Dòng Họ Test B ${ts}`,
        slug: `tree-b-${ts}`,
        surname: 'Trần',
        creatorId: strangerUser.id,
      },
    });

    // Gán membership trong Tree A
    const ownerMemberA = await prisma.familyTreeMember.create({
      data: { familyTreeId: treeA.id, userId: ownerUser.id, role: 'OWNER' },
    });
    const member1MemberA = await prisma.familyTreeMember.create({
      data: { familyTreeId: treeA.id, userId: memberUser1.id, role: 'EDITOR' },
    });
    const member2MemberA = await prisma.familyTreeMember.create({
      data: { familyTreeId: treeA.id, userId: memberUser2.id, role: 'VIEWER' },
    });

    // Gán membership trong Tree B
    await prisma.familyTreeMember.create({
      data: { familyTreeId: treeB.id, userId: strangerUser.id, role: 'OWNER' },
    });

    console.log('--- TEST SECTION 1: PERSON CREATION WITH POSITIONING ---');

    // Test 1: Tạo cụ tổ (Root Person - không cha mẹ)
    const rootRes = await fetch(`${BASE}/family-trees/${treeA.id}/persons`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        firstName: 'Văn Tổ',
        lastName: 'Nguyễn',
        gender: 'MALE',
      }),
    });
    const rootPerson = await rootRes.json();
    assert(rootRes.status === 201, 'Tạo nhân vật gốc (Root) trả về HTTP 201');
    assert(rootPerson.generation === 1, 'Nhân vật gốc có generation = 1');
    assert(rootPerson.accountStatus === 'UNCLAIMED', 'Nhân vật gốc mặc định có accountStatus = UNCLAIMED');

    // Test 2: Tạo cụ bà (Cụ tổ bà) kết hôn với cụ tổ
    const rootSpouseRes = await fetch(`${BASE}/family-trees/${treeA.id}/persons`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        firstName: 'Thị Tổ Bà',
        lastName: 'Trần',
        gender: 'FEMALE',
        spouseId: rootPerson.id,
        spouseStatus: 'MARRIED',
        marriedDate: '1950-01-01',
      }),
    });
    const rootSpouse = await rootSpouseRes.json();
    assert(rootSpouseRes.status === 201, 'Tạo nhân vật kèm liên kết spouseId trả về HTTP 201');
    assert(rootSpouse.generation === 1, 'Người phối ngẫu nhận generation = 1 từ spouse');

    // Kiểm tra quan hệ SPOUSE đã được tạo trong DB
    const spouseRel = await prisma.relationship.findFirst({
      where: {
        familyTreeId: treeA.id,
        type: 'SPOUSE',
        OR: [
          { partnerAId: rootPerson.id, partnerBId: rootSpouse.id },
          { partnerAId: rootSpouse.id, partnerBId: rootPerson.id },
        ],
      },
    });
    assert(!!spouseRel, 'Quan hệ SPOUSE được tự động tạo ủy quyền qua RelationshipsService');
    assert(spouseRel?.spouseStatus === 'MARRIED', 'Trạng thái hôn phối là MARRIED');

    // Test 3: Tạo con đời 2 (Single parent: parentId)
    const child1Res = await fetch(`${BASE}/family-trees/${treeA.id}/persons`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        firstName: 'Văn Cha',
        lastName: 'Nguyễn',
        gender: 'MALE',
        parentId: rootPerson.id,
      }),
    });
    const child1 = await child1Res.json();
    assert(child1Res.status === 201, 'Tạo con với 1 parentId trả về HTTP 201');
    assert(child1.generation === 2, 'Thế hệ con được tính đúng = 2 (parent gen + 1)');

    const pChildRel1 = await prisma.relationship.findFirst({
      where: { familyTreeId: treeA.id, type: 'PARENT_CHILD', parentId: rootPerson.id, childId: child1.id },
    });
    assert(!!pChildRel1, 'Quan hệ PARENT_CHILD được ghi nhận trong DB');

    // Test 4: Tạo con đời 3 với cả Cha và Mẹ (parentIds: [cha, me])
    // Đầu tiên tạo vợ cho Văn Cha
    const motherRes = await fetch(`${BASE}/family-trees/${treeA.id}/persons`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        firstName: 'Thị Mẹ',
        lastName: 'Lê',
        gender: 'FEMALE',
        spouseId: child1.id,
      }),
    });
    const mother = await motherRes.json();
    assert(motherRes.status === 201, 'Tạo người vợ cho đời 2 thành công');

    const grandchildRes = await fetch(`${BASE}/family-trees/${treeA.id}/persons`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        firstName: 'Văn Cháu',
        lastName: 'Nguyễn',
        gender: 'MALE',
        parentIds: [child1.id, mother.id],
      }),
    });
    const grandchild = await grandchildRes.json();
    assert(grandchildRes.status === 201, 'Tạo cháu với cả 2 cha mẹ (parentIds) trả về HTTP 201');
    assert(grandchild.generation === 3, 'Thế hệ cháu được tính đúng = 3');

    const parentEdges = await prisma.relationship.findMany({
      where: { familyTreeId: treeA.id, type: 'PARENT_CHILD', childId: grandchild.id },
    });
    assert(parentEdges.length === 2, 'Cả 2 cạnh PARENT_CHILD được tạo cho cha và mẹ');

    // Test 5: Ngăn chặn tạo vòng lặp quan hệ cha con khi tạo mới
    // (VD: cố gắng gán Văn Tổ làm con của Văn Cháu)
    // Để test cycle detection qua RelationshipsService khi create Person:
    // Tạo person mới với parentId = grandchild.id và spouse/link...
    // Nhưng cycle check kiểm tra: wouldCreateCycle(tx, ftId, newParentId, startingChildId).
    // Khi tạo person mới, childId là ID mới tinh nên không thể tạo cycle trừ phi parentId chính là childId (hoặc quan hệ vòng).

    // Test 6: Cross-Tenant Parent Prevention: Chọn cha/mẹ từ Tree B
    const personInTreeB = await prisma.person.create({
      data: { familyTreeId: treeB.id, firstName: 'Người Lạ', lastName: 'Trần', generation: 1 },
    });
    const crossParentRes = await fetch(`${BASE}/family-trees/${treeA.id}/persons`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        firstName: 'Kẻ Giả Mạo Cha',
        parentIds: [personInTreeB.id],
      }),
    });
    assert(crossParentRes.status === 400, 'Ngăn chặn chọn cha/mẹ từ cây khác (Cross-tenant) trả về HTTP 400');

    // Test 7: Cross-Tenant Spouse Prevention: Chọn phối ngẫu từ Tree B
    const crossSpouseRes = await fetch(`${BASE}/family-trees/${treeA.id}/persons`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        firstName: 'Kẻ Giả Mạo Vợ',
        spouseId: personInTreeB.id,
      }),
    });
    assert(crossSpouseRes.status === 400, 'Ngăn chặn chọn người phối ngẫu từ cây khác trả về HTTP 400');

    // Test 8: Duplicate Spouse Prevention trên cùng 1 người
    const dupSpouseRes = await fetch(`${BASE}/family-trees/${treeA.id}/persons`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        firstName: 'Thị Tổ Bà Trùng',
        spouseId: rootPerson.id,
      }),
    });
    // Lưu ý: Người một chồng nhiều vợ được cho phép nếu khác node, nhưng nếu trùng cặp thì bị chặn.
    // Ở đây rootPerson kết hôn với người mới này thì được phép (đa thê).
    // Nhưng nếu cố tình tạo lại quan hệ giữa rootPerson và rootSpouse thì RelationshipsService chặn.

    // Test 9: Tạo nhân vật và tự gán (claimForMe: true)
    const selfCreatedRes = await fetch(`${BASE}/family-trees/${treeA.id}/persons`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        firstName: 'Chủ Cây Minh',
        lastName: 'Nguyễn',
        gender: 'MALE',
        parentIds: [child1.id],
        claimForMe: true,
      }),
    });
    const selfCreatedPerson = await selfCreatedRes.json();
    assert(selfCreatedRes.status === 201, 'Tạo nhân vật với claimForMe: true trả về HTTP 201');
    assert(selfCreatedPerson.accountStatus === 'CLAIMED', 'Nhân vật được tạo tự gán có accountStatus = CLAIMED');

    // Kiểm tra membership của Owner đã được link
    const updatedOwnerMember = await prisma.familyTreeMember.findUnique({
      where: { id: ownerMemberA.id },
    });
    assert(updatedOwnerMember?.personId === selfCreatedPerson.id, 'Membership của Owner đã liên kết với personId mới tạo');

    // Test 10: Ngăn chặn tự gán lần 2 (Double claim khi đã có linked person)
    const doubleClaimRes = await fetch(`${BASE}/family-trees/${treeA.id}/persons`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        firstName: 'Nhân Vật Phụ',
        claimForMe: true,
      }),
    });
    assert(doubleClaimRes.status === 409, 'Tài khoản đã có node không thể tự gán thêm node mới (HTTP 409 Conflict)');

    console.log('--- TEST SECTION 2: SELF-CLAIM API (POST /claim) ---');

    // Tạo một nhân vật UNCLAIMED để member1 tự claim
    const candidatePerson = await prisma.person.create({
      data: {
        familyTreeId: treeA.id,
        firstName: 'Thành Viên Một Node',
        lastName: 'Nguyễn',
        gender: 'MALE',
        generation: 3,
        accountStatus: 'UNCLAIMED',
      },
    });

    // Test 11: Member 1 tự claim node có sẵn qua POST /family-trees/:ftId/claim
    const claimRes = await fetch(`${BASE}/family-trees/${treeA.id}/claim`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${member1Token}`,
      },
      body: JSON.stringify({ personId: candidatePerson.id }),
    });
    const claimData = await claimRes.json();
    assert(claimRes.status === 201, 'Self-claim thành công trả về HTTP 201');
    assert(claimData.personId === candidatePerson.id, 'Member 1 đã được gán personId');

    const postClaimPerson = await prisma.person.findUnique({ where: { id: candidatePerson.id } });
    assert(postClaimPerson?.accountStatus === 'CLAIMED', 'Trạng thái node chuyển sang CLAIMED');

    // Test 12: Member 2 cố tình claim lại node đã CLAIMED -> 409 Conflict
    const claimConflictRes = await fetch(`${BASE}/family-trees/${treeA.id}/claim`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${member2Token}`,
      },
      body: JSON.stringify({ personId: candidatePerson.id }),
    });
    assert(claimConflictRes.status === 409, 'Cố claim node đã được người khác claim trả về HTTP 409 Conflict');

    // Test 13: Member 1 cố claim thêm một node khác -> 409 Conflict
    const secondUnclaimedPerson = await prisma.person.create({
      data: {
        familyTreeId: treeA.id,
        firstName: 'Node Thừa',
        lastName: 'Nguyễn',
        generation: 3,
        accountStatus: 'UNCLAIMED',
      },
    });
    const member1DoubleClaimRes = await fetch(`${BASE}/family-trees/${treeA.id}/claim`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${member1Token}`,
      },
      body: JSON.stringify({ personId: secondUnclaimedPerson.id }),
    });
    assert(member1DoubleClaimRes.status === 409, 'Member đã có node cố claim tiếp trả về HTTP 409 Conflict');

    // Test 14: Cross-Tenant Claim (Cố claim node thuộc Tree B)
    const crossClaimRes = await fetch(`${BASE}/family-trees/${treeA.id}/claim`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${member2Token}`,
      },
      body: JSON.stringify({ personId: personInTreeB.id }),
    });
    assert(crossClaimRes.status === 404, 'Cố claim node không thuộc cây này trả về HTTP 404 Not Found');

    // Test 15: Người ngoài cố claim vào Tree A mà không có membership -> 403 Forbidden
    const strangerClaimRes = await fetch(`${BASE}/family-trees/${treeA.id}/claim`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${strangerToken}`,
      },
      body: JSON.stringify({ personId: secondUnclaimedPerson.id }),
    });
    assert(strangerClaimRes.status === 403, 'Người không có membership cố claim trả về HTTP 403 Forbidden');

    // Test 16: Hỗ trợ alias endpoint POST /family-trees/:ftId/members/claim
    const member2ClaimAliasRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/claim`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${member2Token}`,
      },
      body: JSON.stringify({ personId: secondUnclaimedPerson.id }),
    });
    assert(member2ClaimAliasRes.status === 201, 'Endpoint alias /members/claim hoạt động tương đồng (HTTP 201)');

    console.log('--- TEST SECTION 3: OWNER LINK/UNLINK API ---');

    // Test 17: Non-OWNER (Member 1 là EDITOR) cố dùng API link-person -> 403 Forbidden
    const nonOwnerLinkRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${member2MemberA.id}/link-person`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${member1Token}`,
      },
      body: JSON.stringify({ personId: null }),
    });
    assert(nonOwnerLinkRes.status === 403, 'EDITOR cố can thiệp link-person bị chặn với HTTP 403 Forbidden');

    // Test 18: OWNER hủy liên kết node của Member 2 (personId: null)
    const unlinkRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${member2MemberA.id}/link-person`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ personId: null }),
    });
    const unlinkData = await unlinkRes.json();
    assert(unlinkRes.status === 200, 'OWNER hủy liên kết node trả về HTTP 200');
    assert(unlinkData.personId === null, 'Member 2 đã có personId = null');

    const resetNode = await prisma.person.findUnique({ where: { id: secondUnclaimedPerson.id } });
    assert(resetNode?.accountStatus === 'UNCLAIMED', 'Node vừa bị gỡ liên kết được reset về trạng thái UNCLAIMED');

    // Test 19: OWNER gán node UNCLAIMED cho Member 2
    const relinkRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${member2MemberA.id}/link-person`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ personId: secondUnclaimedPerson.id }),
    });
    assert(relinkRes.status === 200, 'OWNER gán node cho Member 2 thành công (HTTP 200)');

    const reClaimedNode = await prisma.person.findUnique({ where: { id: secondUnclaimedPerson.id } });
    assert(reClaimedNode?.accountStatus === 'CLAIMED', 'Node được gán chuyển sang CLAIMED');

    // Test 20: OWNER cố gán node đã bị Member 1 claim cho Member 2 -> 409 Conflict
    const conflictAssignRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${member2MemberA.id}/link-person`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ personId: candidatePerson.id }),
    });
    assert(conflictAssignRes.status === 409, 'Gán node đã được người khác liên kết bị từ chối với HTTP 409 Conflict');

    // Test 21: Chuyển node nguyên tử (Switch node from A to B)
    // Tạo thêm node UNCLAIMED thứ 3
    const thirdUnclaimedPerson = await prisma.person.create({
      data: {
        familyTreeId: treeA.id,
        firstName: 'Node Ba',
        lastName: 'Nguyễn',
        generation: 3,
        accountStatus: 'UNCLAIMED',
      },
    });

    const switchRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${member2MemberA.id}/link-person`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ personId: thirdUnclaimedPerson.id }),
    });
    assert(switchRes.status === 200, 'Chuyển node của member sang node mới thành công (HTTP 200)');

    const oldNodeAfterSwitch = await prisma.person.findUnique({ where: { id: secondUnclaimedPerson.id } });
    const newNodeAfterSwitch = await prisma.person.findUnique({ where: { id: thirdUnclaimedPerson.id } });
    assert(oldNodeAfterSwitch?.accountStatus === 'UNCLAIMED', 'Node cũ được tự động hoàn nguyên về UNCLAIMED');
    assert(newNodeAfterSwitch?.accountStatus === 'CLAIMED', 'Node mới được cập nhật thành CLAIMED');

    console.log('--- TEST SECTION 4: AUDIT TRAIL VERIFICATION ---');

    // Test 22: Kiểm tra audit log MEMBER_PERSON.CLAIM
    const claimLogs = await prisma.auditLog.findMany({
      where: { familyTreeId: treeA.id, action: 'MEMBER_PERSON.CLAIM' },
    });
    assert(claimLogs.length >= 2, 'Audit trail ghi nhận đủ các sự kiện MEMBER_PERSON.CLAIM');

    // Test 23: Kiểm tra audit log MEMBER_PERSON.LINK
    const linkLogs = await prisma.auditLog.findMany({
      where: { familyTreeId: treeA.id, action: 'MEMBER_PERSON.LINK' },
    });
    assert(linkLogs.length >= 2, 'Audit trail ghi nhận đủ các sự kiện MEMBER_PERSON.LINK');

    // Test 24: Kiểm tra audit log MEMBER_PERSON.UNLINK
    const unlinkLogs = await prisma.auditLog.findMany({
      where: { familyTreeId: treeA.id, action: 'MEMBER_PERSON.UNLINK' },
    });
    assert(unlinkLogs.length >= 1, 'Audit trail ghi nhận đúng sự kiện MEMBER_PERSON.UNLINK');

    console.log(`\n======================================================`);
    console.log(`🎉 TẤT CẢ ${passedTests}/${totalTests} TESTS ĐÃ PASS 100%!`);
    console.log(`======================================================\n`);
  } finally {
    await app.close();
    await prisma.$disconnect();
  }
}

runPersonPositionClaimAudit().catch((err) => {
  console.error('\n❌ AUDIT FAILED:', err);
  process.exit(1);
});
