# Gia Phả — Nền tảng gia phả cho mọi gia đình

> **Mỗi gia đình một cây gia phả riêng** — dù là họ Lê, họ Nguyễn hay hai nhánh họ Lê khác nhau không liên quan. Họ chỉ là thông tin mô tả; các cây hoàn toàn độc lập.

## Kiến trúc (Multi-Tenant)

| Khái niệm | Ý nghĩa |
|---|---|
| **User** | Tài khoản đăng nhập (email + mật khẩu) |
| **Person** | Nhân vật trên cây — **không cần tài khoản** (ông cố, bà nội…) |
| **FamilyTree** | Workspace riêng của một gia đình; mọi dữ liệu gắn `familyTreeId` |
| **FamilyTreeMember** | User ∈ FamilyTree với vai trò **OWNER / ADMIN / EDITOR / VIEWER** |
| **Relationship** | PARENT_CHILD (đa cha, có ADOPTIVE/STEP) & SPOUSE (đa hôn phối) |
| **Invitation** | Mời gắn vào Person có sẵn → người thân claim "Đây là tôi", không sinh bản sao |

Công nghệ: NestJS + Prisma + PostgreSQL · React 18 + Vite + Tailwind · d3 (cây top-down có cặp vợ chồng) · JWT + Guards tenant-isolation · AuditLog DB.

## Chạy dự án

```bash
# 1. Database (Docker Desktop phải mở)
docker compose -f docker/docker-compose.yml up -d      # PostgreSQL :5445

# 2. Backend (terminal 1)
cd backend && npm install
npx prisma db push        # đồng bộ schema
npm run db:seed           # dữ liệu demo 3 gia phả
npm run dev               # http://localhost:4000

# 3. Frontend (terminal 2)
cd frontend && npm install && npm run dev   # http://localhost:3000
```

## Tài khoản demo (sau seed)

> 📖 Xem hướng dẫn chi tiết & kịch bản kiểm thử tại: [THONG_TIN_TAI_KHOAN_MAU.md](file:///d:/Du_An/GiaPha/giapha/THONG_TIN_TAI_KHOAN_MAU.md)

| Email | Mật khẩu | Vai trò |
|---|---|---|
| `khuong@giapha.com` | `Admin@123` | OWNER "Gia phả Lê A" (PRIVATE) + SUPER_ADMIN nền tảng |
| `hoa@giapha.com` | `Member@123` | OWNER "Gia phả Lê B" (PUBLIC) |
| `minh@nguyen.vn` | `Member@123` | OWNER "Nguyễn bên ngoại" · có lời mời PENDING vào Lê A (token: `demo-invite-cau-2-token`) |

## API chính

```
POST /auth/register | login | logout | me
GET/POST /family-trees (+ /my, /discover) · PATCH/DELETE /family-trees/:ftId
GET/POST /family-trees/:ftId/persons (+ search) · PUT/DELETE .../persons/:pid
POST/DELETE /family-trees/:ftId/relationships · GET .../tree-data
GET/PATCH/DELETE /family-trees/:ftId/members ...
GET/POST/DELETE /family-trees/:ftId/invitations · GET /invitations/:token · POST .../accept | reject
GET/POST/PUT/DELETE /family-trees/:ftId/events | /news (+ /:id/publish) | /milestones
GET /family-trees/:ftId/audit-logs (sắp ghép UI) · PATCH .../settings · POST .../transfer-ownership
```

## Quy tắc phân quyền (trong từng gia phả)

| Chức năng | VIEWER | EDITOR | ADMIN | OWNER |
|---|:-:|:-:|:-:|:-:|
| Xem cây & phả hệ | ✅ | ✅ | ✅ | ✅ |
| Thêm/sửa Person & quan hệ (Vợ/chồng) | ❌ | ✅ | ✅ | ✅ |
| Xóa Person | ❌ | ❌ | ✅ | ✅ |
| Xem Cột mốc, Tin tức (Published), Sự kiện | ✅ | ✅ | ✅ | ✅ |
| Xem Tin tức nội bộ (Draft) | ❌ | ❌ | ✅ | ✅ |
| Thêm/sửa/xóa Cột mốc, Tin tức, Sự kiện, Xuất bản | ❌ | ❌ | ✅ | ✅ |
| Mời / duyệt / đổi vai trò | ❌ | ❌ | ✅ | ✅ |
| Đổi privacy / settings / chuyển quyền / xóa cây | ❌ | ❌ | ❌ | ✅ |

## 📖 Tài liệu
- Kế hoạch kiến trúc: `docs/plans/plan-multi-tenant.md`
- Nhật ký thay đổi: `logs/CHANGELOG.md`
- Backup DB trước migration: `logs/db-backup-pre-multitenant.sql`
