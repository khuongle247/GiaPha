import { PrismaClient, Role, Gender, EventType } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Clean old data in correct order
  await prisma.event.deleteMany({});
  await prisma.news.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.member.deleteMany({});

  const adminPassword = await bcrypt.hash('Admin@123', 10);
  const memberPassword = await bcrypt.hash('Member@123', 10);

  // 1. Create family members
  // Generation 1 (Thủy tổ)
  const ongTo = await prisma.member.create({
    data: {
      firstName: 'An',
      lastName: 'Nguyễn Văn',
      gender: Gender.MALE,
      birthDate: new Date('1920-05-10'),
      bio: 'Người sáng lập dòng họ Nguyễn miền Nam.',
      generation: 1,
    },
  });

  // Generation 2
  const bacHai = await prisma.member.create({
    data: {
      firstName: 'Bình',
      lastName: 'Nguyễn Văn',
      gender: Gender.MALE,
      birthDate: new Date('1945-08-15'),
      bio: 'Trưởng chi họ 1, cư trú tại Bến Tre.',
      generation: 2,
      parentId: ongTo.id,
    },
  });

  const coBa = await prisma.member.create({
    data: {
      firstName: 'Cúc',
      lastName: 'Nguyễn Thị',
      gender: Gender.FEMALE,
      birthDate: new Date('1948-11-20'),
      bio: 'Định cư tại Cần Thơ.',
      generation: 2,
      parentId: ongTo.id,
    },
  });

  // Generation 3
  const anhTu = await prisma.member.create({
    data: {
      firstName: 'Dũng',
      lastName: 'Nguyễn Văn',
      gender: Gender.MALE,
      birthDate: new Date('1975-03-12'),
      bio: 'Kỹ sư nông nghiệp tại Tiền Giang.',
      generation: 3,
      parentId: bacHai.id,
    },
  });

  const chiNam = await prisma.member.create({
    data: {
      firstName: 'Em',
      lastName: 'Nguyễn Thị',
      gender: Gender.FEMALE,
      birthDate: new Date('1978-09-25'),
      bio: 'Giáo viên trung học.',
      generation: 3,
      parentId: bacHai.id,
    },
  });

  // 2. Create Users linked to Members
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@giapha.com',
      password: adminPassword,
      role: Role.SUPER_ADMIN,
      memberId: ongTo.id,
    },
  });

  const normalUser = await prisma.user.create({
    data: {
      email: 'member@giapha.com',
      password: memberPassword,
      role: Role.MEMBER,
      memberId: anhTu.id,
    },
  });

  // 3. Create News
  await prisma.news.create({
    data: {
      title: 'Họp mặt dòng họ Nguyễn thường niên 2026',
      content: 'Ban liên lạc dòng họ Nguyễn kính mời toàn thể con cháu gần xa về tham dự buổi họp mặt thường niên 2026 được tổ chức tại Nhà thờ họ (Bến Tre). Thời gian từ 8h00 ngày 25/12/2026. Chương trình bao gồm Lễ dâng hương kính nhớ tổ tiên, báo cáo tình hình quỹ khuyến học và liên hoan gia tộc.',
      published: true,
      publishedAt: new Date(),
      authorId: adminUser.id,
    },
  });

  await prisma.news.create({
    data: {
      title: 'Phát động quỹ khuyến học năm học mới',
      content: 'Nhằm khuyến khích tinh thần học tập của thế hệ trẻ trong dòng họ, Ban trị sự chính thức phát động quyên góp xây dựng Quỹ khuyến học năm 2026-2027. Mọi đóng góp xin gửi về thủ quỹ chi họ.',
      published: true,
      publishedAt: new Date(),
      authorId: adminUser.id,
    },
  });

  // 4. Create Events
  await prisma.event.create({
    data: {
      title: 'Lễ Giỗ Tổ thường niên',
      description: 'Lễ giỗ tổ dòng họ Nguyễn miền Nam tưởng nhớ Cụ Tổ sáng lập dòng họ.',
      eventType: EventType.MEMORIAL,
      eventDate: new Date('2026-08-20T08:00:00Z'),
      location: 'Nhà thờ họ Nguyễn (Bến Tre)',
      createdBy: adminUser.id,
    },
  });

  await prisma.event.create({
    data: {
      title: 'Họp mặt hội đồng gia tộc',
      description: 'Họp trù bị chuẩn bị cho lễ giỗ tổ và báo cáo kết quả hoạt động khuyến học chi họ.',
      eventType: EventType.FAMILY_MEETING,
      eventDate: new Date('2026-07-28T09:00:00Z'),
      location: 'Nhà hội đồng gia tộc (Cần Thơ)',
      createdBy: adminUser.id,
    },
  });

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
