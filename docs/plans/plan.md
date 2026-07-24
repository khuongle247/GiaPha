# 🗺️ Kế Hoạch Phát Triển

> Thư mục: `docs/plans/` — Chứa tất cả kế hoạch phát triển.
> Có thể mở rộng thêm: `plan-phase2.md`, `plan-sprint-1.md`, `plan-feature-xyz.md`...

## Tổng Quan
Dự án **Gia Phả Dòng Họ** - Hệ thống quản lý gia phả hiện đại.

## Công Nghệ
- **Backend**: NestJS + Prisma + PostgreSQL
- **Frontend**: React 18 + Vite + Tailwind CSS
- **Auth**: JWT + Passport

## Các Giai Đoạn

### ✅ Phase 1 - MVP (Hoàn thành)
- [x] Backend NestJS + Prisma setup
- [x] Frontend React + Vite + Tailwind setup
- [x] Module Auth (Login/Register/JWT)
- [x] Module Members (CRUD)
- [x] Module Family Tree
- [x] Module News
- [x] Module Events
- [x] Database schema cơ bản

### 🔄 Phase 2 - Nâng Cao
- [ ] Hoàn thiện UI/UX
- [ ] Tích hợp API thực tế
- [ ] Responsive mobile
- [ ] Form validation
- [ ] Error handling & loading
- [ ] Performance optimization

### 📋 Phase 3 - Mở Rộng
- [ ] Tìm kiếm nâng cao
- [ ] Biểu đồ gia phả tương tác (d3.js)
- [ ] Xuất PDF
- [ ] Realtime notifications
- [ ] Upload file
- [ ] Phân quyền chi tiết

### 🚀 Phase 4 - Production
- [ ] Unit + E2E Testing
- [ ] CI/CD Pipeline
- [ ] Docker
- [ ] Monitoring
- [ ] Backup & Recovery
- [ ] Documentation hoàn chỉnh

## Tech Debt
- [ ] Kiểm tra dependencies lỗi thời
- [ ] Thêm Prettier config
- [ ] Chuẩn hóa API response
- [ ] Rate limiting
- [ ] Tối ưu database queries
- [ ] CORS production