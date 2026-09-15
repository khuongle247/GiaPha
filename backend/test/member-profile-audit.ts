import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { ValidationPipe } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function runMemberProfileAudit() {
  console.log('=== KHỞI ĐỘNG SUITE TEST PROFILE & MEMBERS REORGANIZATION ===\n');

  const app = await NestFactory.create(AppModule, { logger: false });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(4008);
  const BASE = 'http://127.0.0.1:4008';

  try {
    const pwdHash = await bcrypt.hash('Password@123', 10);
    const ts = Date.now();

    // 1. Tạo user Owner và Member
    const ownerUser = await prisma.user.create({
      data: { email: `owner-${ts}@test.com`, password: pwdHash, fullName: 'Chủ Gia Phả Test' },
    });
    const memberUser = await prisma.user.create({
      data: { email: `member-${ts}@test.com`, password: pwdHash, fullName: 'Thành Viên Con Test' },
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

    const ownerToken = await login(ownerUser.email);
    const memberToken = await login(memberUser.email);

    // 2. Tạo Tree
    const treeA = await prisma.familyTree.create({
      data: {
        name: 'Dòng Họ Test Hồ Sơ & Danh Bạ Dài Xuống Dòng',
        slug: `test-tree-${ts}`,
        surname: 'Nguyễn',
        creatorId: ownerUser.id,
      },
    });
    await prisma.familyTreeMember.create({
      data: { familyTreeId: treeA.id, userId: ownerUser.id, role: 'OWNER' },
    });
    console.log('✅ 1. Tạo cây gia phả thành công:', treeA.id);

    // 3. Tạo Person cha và Person con trên cây
    const parentPerson = await prisma.person.create({
      data: {
        familyTreeId: treeA.id,
        firstName: 'Văn A',
        lastName: 'Nguyễn',
        gender: 'MALE',
        bio: 'Người cha mẫu mực',
        generation: 1,
      },
    });

    const childPerson = await prisma.person.create({
      data: {
        familyTreeId: treeA.id,
        firstName: 'Thị B',
        lastName: 'Nguyễn',
        gender: 'FEMALE',
        generation: 2,
      },
    });

    // Quan hệ cha - con
    await prisma.relationship.create({
      data: {
        familyTreeId: treeA.id,
        type: 'PARENT_CHILD',
        parentId: parentPerson.id,
        childId: childPerson.id,
      },
    });
    console.log('✅ 2. Tạo Person cha và con cùng quan hệ huyết thống thành công');

    // 4. Thêm thành viên VIEWER và liên kết với Person node con
    const memberRecord = await prisma.familyTreeMember.create({
      data: {
        familyTreeId: treeA.id,
        userId: memberUser.id,
        role: 'VIEWER',
        personId: childPerson.id,
      },
    });
    console.log('✅ 3. Thêm thành viên VIEWER và liên kết với Person node con');

    // 5. TEST: Member self-profile update qua PATCH /users/me
    const profilePayload = {
      fullName: 'Nguyễn Thị B (Đã Cập Nhật)',
      avatar: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      occupation: 'Bác sĩ Đa khoa',
      currentResidence: 'TP. Hồ Chí Minh',
      phone: '0901234567',
      bio: 'Yêu thích nghiên cứu y học cổ truyền và lịch sử gia phả.',
      familyTreeId: treeA.id,
    };

    const updateRes = await fetch(`${BASE}/users/me`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${memberToken}`,
      },
      body: JSON.stringify(profilePayload),
    });

    if (updateRes.status !== 200) {
      const errText = await updateRes.text();
      throw new Error(`PATCH /users/me status ${updateRes.status}: ${errText}`);
    }
    const updateData = await updateRes.json();
    if (updateData.fullName !== profilePayload.fullName) {
      throw new Error('FullName user không khớp sau khi update');
    }
    if (!updateData.avatar) {
      throw new Error('Avatar user chưa được lưu');
    }

    // Verify Person node in DB was synchronized
    const updatedPerson = await prisma.person.findUnique({
      where: { id: childPerson.id },
    });
    if (!updatedPerson) throw new Error('Không tìm thấy Person node');
    if (!updatedPerson.avatar) throw new Error('Avatar chưa được đồng bộ vào Person node trên cây');
    if (
      !updatedPerson.bio ||
      !updatedPerson.bio.includes('Nghề nghiệp: Bác sĩ Đa khoa') ||
      !updatedPerson.bio.includes('Nơi ở: TP. Hồ Chí Minh')
    ) {
      throw new Error(`Bio chưa được đồng bộ đúng vào Person node: ${updatedPerson.bio}`);
    }
    console.log('✅ 4. PATCH /users/me: Cập nhật hồ sơ cá nhân và đồng bộ tự động vào Person node PASS');

    // 6. TEST: GET /family-trees/:treeId/members returns enriched parentage info
    const listRes = await fetch(`${BASE}/family-trees/${treeA.id}/members`, {
      headers: { Authorization: `Bearer ${memberToken}` },
    });
    if (listRes.status !== 200) {
      throw new Error(`GET /members status ${listRes.status}`);
    }
    const membersList = await listRes.json();
    const foundMember = membersList.find((m: any) => m.userId === memberUser.id);
    if (!foundMember) throw new Error('Không tìm thấy thành viên trong danh bạ');
    if (!foundMember.person) throw new Error('Thành viên thiếu thông tin person');
    if (!foundMember.person.relationshipsAsChild || foundMember.person.relationshipsAsChild.length === 0) {
      throw new Error('relationshipsAsChild bị thiếu trong danh sách members');
    }
    const parentData = foundMember.person.relationshipsAsChild[0]?.parent;
    if (!parentData || parentData.firstName !== 'Văn A') {
      throw new Error('Thông tin cha mẹ không chính xác trong relationshipsAsChild');
    }
    console.log('✅ 5. GET /members: Trả về đầy đủ thông tin cha mẹ (relationshipsAsChild) PASS');

    // 7. TEST: Tree cover image update permissions
    const fakeCover = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    // VIEWER cannot update tree cover
    const viewerPatchRes = await fetch(`${BASE}/family-trees/${treeA.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${memberToken}`,
      },
      body: JSON.stringify({ coverImage: fakeCover }),
    });
    if (viewerPatchRes.status !== 403) {
      throw new Error(`Expected 403 for VIEWER cover update, got ${viewerPatchRes.status}`);
    }

    // OWNER can update tree cover
    const ownerCoverRes = await fetch(`${BASE}/family-trees/${treeA.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ coverImage: fakeCover }),
    });
    if (ownerCoverRes.status !== 200) {
      throw new Error(`Expected 200 for OWNER cover update, got ${ownerCoverRes.status}`);
    }
    const ownerCoverData = await ownerCoverRes.json();
    if (ownerCoverData.coverImage !== fakeCover) {
      throw new Error('OWNER không cập nhật được coverImage');
    }
    console.log('✅ 6. PATCH /family-trees/:id: Chỉ OWNER mới đổi được ảnh đại diện cây PASS');

    // 8. TEST: Member role management by OWNER (transferred from FtMembers to FtPersons)
    const roleChangeRes = await fetch(`${BASE}/family-trees/${treeA.id}/members/${memberRecord.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ role: 'EDITOR' }),
    });
    if (roleChangeRes.status !== 200) {
      throw new Error(`Expected 200 for role change, got ${roleChangeRes.status}`);
    }
    const roleChangeData = await roleChangeRes.json();
    if (roleChangeData.role !== 'EDITOR') {
      throw new Error('Role không đổi thành EDITOR');
    }
    console.log('✅ 7. PATCH /members/:id: OWNER đổi vai trò thành viên sang EDITOR PASS');

    // Clean up audit data
    await prisma.relationship.deleteMany({ where: { familyTreeId: treeA.id } });
    await prisma.familyTreeMember.deleteMany({ where: { familyTreeId: treeA.id } });
    await prisma.person.deleteMany({ where: { familyTreeId: treeA.id } });
    await prisma.auditLog.deleteMany({ where: { familyTreeId: treeA.id } });
    await prisma.familyTree.delete({ where: { id: treeA.id } });
    await prisma.user.deleteMany({ where: { id: { in: [ownerUser.id, memberUser.id] } } });
    console.log('✅ 8. Dọn dẹp dữ liệu audit test sạch sẽ');

    console.log('\n=========================================');
    console.log('TẤT CẢ KỊCH BẢN AUDIT PROFILE & MEMBERS ĐỀU PASS!');
    console.log('=========================================');
  } finally {
    await app.close();
  }
}

runMemberProfileAudit()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ FAILED AUDIT TEST:', err);
    process.exit(1);
  });
