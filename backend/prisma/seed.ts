/**
 * Seed dữ liệu demo đa gia phả.
 * Chạy: npm run db:seed
 */
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

function d(y: number, m = 1, day = 1) {
  return new Date(Date.UTC(y, m - 1, day));
}

async function main() {
  console.log('Seeding database...');

  await prisma.auditLog.deleteMany();
  await prisma.invitation.deleteMany();
  await prisma.relationship.deleteMany();
  await prisma.familyTreeMember.deleteMany();
  await prisma.person.deleteMany();
  await prisma.familyTree.deleteMany();
  await prisma.user.deleteMany();

  const pwdAdmin = await bcrypt.hash('Admin@123', 10);
  const pwdUser = await bcrypt.hash('Member@123', 10);

  const khuong = await prisma.user.create({
    data: { email: 'khuong@giapha.com', password: pwdAdmin, fullName: 'Khương Lê', role: 'SUPER_ADMIN' },
  });
  const hoa = await prisma.user.create({
    data: { email: 'hoa@giapha.com', password: pwdUser, fullName: 'Hòa Lê' },
  });
  const minh = await prisma.user.create({
    data: { email: 'minh@nguyen.vn', password: pwdUser, fullName: 'Minh Nguyễn' },
  });

  // ===== GIA PHẢ 1 — họ Lê nhánh A (owner khuong) =====
  const treeLeA = await prisma.familyTree.create({
    data: {
      name: 'Gia phả gia đình Lê A',
      slug: 'le-a',
      surname: 'Lê',
      description: 'Nhánh Lê tại Hà Nội, ghi từ đời ông cố.',
      privacy: 'PRIVATE',
      creatorId: khuong.id,
    },
  });
  await prisma.familyTreeMember.create({
    data: { familyTreeId: treeLeA.id, userId: khuong.id, role: 'OWNER' },
  });

  const mkPerson = (
    firstName: string,
    lastName: string,
    gender: 'MALE' | 'FEMALE',
    gen: number,
    birth?: Date,
    death?: Date,
  ) =>
    prisma.person.create({
      data: {
        familyTreeId: treeLeA.id,
        firstName,
        lastName,
        gender,
        generation: gen,
        birthDate: birth ?? null,
        deathDate: death ?? null,
        createdByUserId: khuong.id,
      },
    });

  const ongCo = await mkPerson('Văn Đức', 'Lê', 'MALE', 1, d(1920), d(2005));
  const baCo = await mkPerson('Thị Bích', 'Trần', 'FEMALE', 1, d(1924), d(2010));
  const ongNoi = await mkPerson('Văn An', 'Lê', 'MALE', 2, d(1948));
  const chuMai = await mkPerson('Thị Mai', 'Lê', 'FEMALE', 2, d(1952));
  const chaKhuong = await mkPerson('Văn Bình', 'Lê', 'MALE', 3, d(1972));
  void chuMai; void baCo;

  await prisma.relationship.create({ data: { familyTreeId: treeLeA.id, type: 'SPOUSE', partnerAId: ongCo.id, partnerBId: baCo.id } });
  await prisma.relationship.create({ data: { familyTreeId: treeLeA.id, type: 'PARENT_CHILD', parentId: ongCo.id, childId: ongNoi.id } });
  await prisma.relationship.create({ data: { familyTreeId: treeLeA.id, type: 'PARENT_CHILD', parentId: ongNoi.id, childId: chaKhuong.id } });

  // "Cậu 2" — node chờ mời CLAIM (kịch bản C)
  const cauHai = await mkPerson('Văn Cường', 'Lê', 'MALE', 3, d(1975));

  // Khương claim chính mình
  const khuongNode = await mkPerson('Quang Khương', 'Lê', 'MALE', 4, d(1998));
  await prisma.relationship.create({
    data: { familyTreeId: treeLeA.id, type: 'PARENT_CHILD', parentId: chaKhuong.id, childId: khuongNode.id },
  });
  await prisma.familyTreeMember.update({
    where: { familyTreeId_userId: { familyTreeId: treeLeA.id, userId: khuong.id } },
    data: { personId: khuongNode.id },
  });
  await prisma.person.update({ where: { id: khuongNode.id }, data: { accountStatus: 'CLAIMED' } });

  // Lời mời PENDING gắn node Cậu 2 → minh@nguyen.vn
  await prisma.invitation.create({
    data: {
      familyTreeId: treeLeA.id,
      inviterUserId: khuong.id,
      targetEmail: 'minh@nguyen.vn',
      token: 'demo-invite-cau-2-token',
      role: 'EDITOR',
      personId: cauHai.id,
      status: 'PENDING',
      expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
    },
  });
  await prisma.person.update({ where: { id: cauHai.id }, data: { accountStatus: 'INVITED' } });

  // ===== CỘT MỐC LỊCH SỬ (port từ bản cũ — 5 mốc mặc định) =====
  const defaultMilestones = [
    { date: d(1920), event: 'Thủy tổ khai sinh dòng họ tại làng Việt Khê', icon: 'Star' },
    { date: d(1945), event: 'Thế hệ thứ 2 phát triển, lập nghiệp mở rộng gia tộc', icon: 'Heart' },
    { date: d(1975), event: 'Thế hệ thứ 3 - Thời kỳ hội nhập, định cư nhiều tỉnh miền Tây', icon: 'Star' },
    { date: d(2000), event: 'Thế hệ thứ 4 - Kết nối tri thức và toàn cầu hóa', icon: 'Heart' },
    { date: d(2026), event: 'Số hóa gia phả dòng tộc - Kết nối cội nguồn muôn đời', icon: 'Star' },
  ];
  for (const m of defaultMilestones) {
    await prisma.milestone.create({
      data: { familyTreeId: treeLeA.id, date: m.date, event: m.event, icon: m.icon, createdByUserId: khuong.id },
    });
  }

  console.log('[OK] Tree le-a:', treeLeA.slug);

  // ===== GIA PHẢ 2 — họ Lê nhánh B (owner hoa) — KHÔNG liên quan cây 1 =====
  const treeLeB = await prisma.familyTree.create({
    data: {
      name: 'Gia phả gia đình Lê B',
      slug: 'le-b-hai-duong',
      surname: 'Lê',
      description: 'Nhánh Lê Hải Dương — chỉ đến đời ông nội.',
      privacy: 'PUBLIC',
      creatorId: hoa.id,
    },
  });
  await prisma.familyTreeMember.create({
    data: { familyTreeId: treeLeB.id, userId: hoa.id, role: 'OWNER' },
  });

  const b1 = await prisma.person.create({
    data: { familyTreeId: treeLeB.id, firstName: 'Văn Tuyên', lastName: 'Lê', gender: 'MALE', generation: 1, birthDate: d(1935), createdByUserId: hoa.id },
  });
  const b2 = await prisma.person.create({
    data: { familyTreeId: treeLeB.id, firstName: 'Văn Sỹ', lastName: 'Lê', gender: 'MALE', generation: 2, birthDate: d(1960), createdByUserId: hoa.id },
  });
  await prisma.relationship.create({
    data: { familyTreeId: treeLeB.id, type: 'PARENT_CHILD', parentId: b1.id, childId: b2.id },
  });

  // ===== GIA PHẢ 3 — họ Nguyễn của Minh =====
  const treeNguyen = await prisma.familyTree.create({
    data: {
      name: 'Gia phả họ Nguyễn bên ngoại',
      slug: 'nguyen-minh',
      surname: 'Nguyễn',
      description: 'Cây nhỏ dòng Nguyễn.',
      privacy: 'FAMILY_ONLY',
      creatorId: minh.id,
    },
  });
  await prisma.familyTreeMember.create({
    data: { familyTreeId: treeNguyen.id, userId: minh.id, role: 'OWNER' },
  });
  await prisma.person.create({
    data: { familyTreeId: treeNguyen.id, firstName: 'Văn Thân', lastName: 'Nguyễn', gender: 'MALE', generation: 1, birthDate: d(1930), createdByUserId: minh.id },
  });

  await prisma.milestone.create({
    data: { familyTreeId: treeLeB.id, date: d(1935), event: 'Ông Văn Tuyên lập nghiệp tại Hải Dương', icon: 'Heart', createdByUserId: hoa.id },
  });
  await prisma.milestone.create({
    data: { familyTreeId: treeNguyen.id, date: d(1930), event: 'Ông Văn Thân khai lập nhánh Nguyễn', icon: 'Users', createdByUserId: minh.id },
  });

  console.log('Seeding completed successfully!');
  console.log('Tài khoản demo:');
  console.log('  khuong@giapha.com / Admin@123   → OWNER le-a (PRIVATE)');
  console.log('  hoa@giapha.com / Member@123     → OWNER le-b-hai-duong (PUBLIC)');
  console.log('  minh@nguyen.vn / Member@123     → OWNER nguyen-minh + invite PENDING vào le-a');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });