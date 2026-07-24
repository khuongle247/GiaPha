# 🚀 Hướng Dẫn Cài Đặt

> Thư mục: `docs/guides/` — Chứa tất cả hướng dẫn sử dụng.
> Có thể mở rộng thêm: `deployment-guide.md`, `troubleshooting.md`, `contributing.md`...

## Yêu Cầu Hệ Thống
- Node.js >= 18.x
- PostgreSQL >= 14.x
- npm hoặc yarn

## Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Sửa file .env với thông tin database của bạn
npm run dev
```

Backend chạy tại `http://localhost:4000`

## Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend chạy tại `http://localhost:3000`

## Database Setup

```bash
cd backend
# Generate migration
npm run migration:generate
# Run migration
npm run migration:run
# Seed data (optional)
npm run db:seed