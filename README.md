# Gia Phả Dòng Họ

Hệ thống quản lý gia phả hiện đại với kiến trúc fullstack.

> **Created by Kyro**

## Công Nghệ

| Layer | Công nghệ |
|-------|-----------|
| Backend | NestJS + TypeScript + Prisma + PostgreSQL |
| Frontend | React 18 + Vite + Tailwind CSS |
| Auth | JWT + Passport |
| State | Zustand + TanStack Query |
| Forms | React Hook Form + Zod |

## Cấu trúc thư mục

```
giapha/
├── backend/               # NestJS API server
│   ├── src/modules/       # auth, users, members, family-tree, news, events
│   ├── prisma/            # Database schema & migrations
│   └── package.json
│
├── frontend/              # React SPA
│   ├── src/pages/         # Home, Login, Register, Members, FamilyTree, News, Events
│   └── package.json
│
├── docs/                  # 📚 Tài liệu dự án (có thể mở rộng)
│   ├── rules/             # Quy tắc phát triển
│   │   └── rule_AI.md
│   ├── plans/             # Kế hoạch phát triển
│   │   └── plan.md
│   ├── architecture/      # Kiến trúc hệ thống
│   │   └── architecture.md
│   └── guides/            # Hướng dẫn
│       └── setup-guide.md
│
└── logs/                  # 📝 Nhật ký thay đổi (bắt buộc ghi)
    └── CHANGELOG.md
```

> **Lưu ý**: Cấu trúc `docs/` được thiết kế theo module — mỗi category là một thư mục riêng. Khi dự án lớn lên, chỉ cần thêm file mới vào thư mục tương ứng, không lo quá tải.

## Cài đặt nhanh

Để khởi chạy dự án lần đầu tiên (hoặc khi mới clone dự án về):

### Cách 1: Sử dụng Script tự động (Khuyên dùng)
1. Mở **Docker Desktop** trên máy tính của bạn.
2. Chạy file script tương ứng với hệ điều hành ở thư mục gốc của dự án:
   * **Windows**: Click đúp vào file `setup.bat` (hoặc chạy trong cmd: `setup.bat`).
   * **macOS / Linux**: Chạy lệnh `chmod +x setup.sh && ./setup.sh` trong terminal.
3. Script sẽ tự động:
   * Tạo tệp `backend/.env` từ `.env.example` và cấu hình cổng PostgreSQL thành `5445`.
   * Khởi chạy PostgreSQL Container thông qua `docker-compose.yml`.
   * Cài đặt toàn bộ thư viện (`npm install`) cho cả frontend và backend.
   * Chạy Prisma database migration (`prisma db push`).

### Cách 2: Khởi chạy thủ công

1. **Khởi động database qua Docker Compose:**
   Mở **Docker Desktop**, chạy lệnh sau ở thư mục gốc:
   ```bash
   docker compose -f docker/docker-compose.yml up -d
   ```
   *(PostgreSQL sẽ chạy tại cổng `5445`)*

2. **Cấu hình & khởi chạy Backend (NestJS):**
   ```bash
   cd backend
   npm install
   # Sao chép và cấu hình file .env phù hợp với cổng 5445
   cp .env.example .env
   # Thực hiện đồng bộ cấu trúc bảng và chạy dev server
   npx prisma db push
   npm run dev
   ```
   *Backend chạy tại: `http://localhost:4000`*

3. **Khởi chạy Frontend (Vite):**
   ```bash
   cd ../frontend
   npm install
   npm run dev
   ```
   *Frontend chạy tại: `http://localhost:3000`*

---

## 🔑 Tài khoản kiểm thử (Demo Accounts)

Hệ thống đã được nạp sẵn dữ liệu mẫu sau khi chạy `npm run db:seed`:

| Vai trò | Email | Mật khẩu | Quyền hạn |
| :--- | :--- | :--- | :--- |
| **SUPER_ADMIN** | `admin@giapha.com` | `Admin@123` | Toàn quyền (Thêm, sửa, xóa thành viên dòng họ, xuất bản tin tức, tạo sự kiện) |
| **MEMBER** | `member@giapha.com` | `Member@123` | Xem phả hệ và nhận các thông báo của gia tộc |

---

## API Chính

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/auth/login` | Đăng nhập |
| POST | `/auth/register` | Đăng ký |
| GET | `/members` | Danh sách thành viên |
| GET | `/members/tree` | Cây gia phả |
| GET | `/family-tree` | Cây đầy đủ |
| GET/POST/PUT/DELETE | `/news` | Tin tức CRUD |
| GET/POST/PUT/DELETE | `/events` | Sự kiện CRUD |

## Roles

| Role | Quyền |
|------|-------|
| GUEST | Chỉ xem |
| MEMBER | Xem, sửa hồ sơ |
| ADMIN | Quản lý nội dung |
| SUPER_ADMIN | Toàn quyền |

## 📖 Xem thêm

- [Quy tắc phát triển](docs/rules/rule_AI.md)
- [Kế hoạch phát triển](docs/plans/plan.md)
- [Kiến trúc hệ thống](docs/architecture/architecture.md)
- [Hướng dẫn cài đặt](docs/guides/setup-guide.md)
- [Nhật ký thay đổi](logs/CHANGELOG.md)