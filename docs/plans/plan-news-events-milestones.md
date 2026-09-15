# Kế hoạch: Khôi phục Tin tức – Sự kiện – Cột mốc lịch sử (bản tenant)

> Trạng thái: **HOÀN THÀNH (DONE) — ĐÃ NGHIỆM THU TẤT CẢ A → B → C → D (2026-09-07)**
> Nguồn đối chiếu UI cũ: `logs/old-home.tsx`, `logs/old-news.tsx`, `logs/old-events.tsx`, `logs/old-ms.ts`.

## A — Cột mốc lịch sử → Trang tổng quan (FtOverview) [DONE]
- A1 Schema: model `Milestone` gắn `familyTreeId` (cascade): `date`, `event`, `icon ∈ Star|Heart|Users|Calendar`, `createdByUserId`, index `(familyTreeId, date)`. (Đã xác minh trong `schema.prisma`).
- A2 Backend: module `milestones/` — `GET/POST/PUT/DELETE /family-trees/:ftId/milestones`; GET mọi thành viên, ghi `@FtRoles('ADMIN','OWNER')`, audit `MILESTONE.*`. (Đã xác minh trong `milestones.controller.ts` & `milestones.service.ts`).
- A3 Seed: 5 mốc lịch sử cũ (1920 Thủy tổ → 2026 Số hóa) vào `le-a`; mỗi tree mới tạo qua API tự có mốc "Gia phả được số hóa". (Đã xác minh trong `seed.ts` & `family-trees.service.ts`).
- A4 Frontend: `components/MilestoneTimeline.tsx` — timeline zic-zac cũ (line giữa, icon dot, năm serif lớn, ngày dương + âm lịch qua `utils/lunar`), modal Thêm/Sửa, hover Xóa; nhúng vào **FtOverview**. (Đã xác minh trong `MilestoneTimeline.tsx` & `FtOverview.tsx`).

## B — Tin tức (FtNews) [DONE]
- B1 Backend rule đọc: ADMIN/OWNER thấy cả DRAFT; VIEWER/EDITOR/PUBLIC_READ chỉ thấy `published` (= thông báo cho thành viên). Giữ `POST :id/publish`. (Đã xác minh trong `content.controller.ts` & `content.service.ts`).
- B2 `pages/ft/FtNews.tsx`: card ảnh bìa (FileReader base64), badge DRAFT/PUBLISHED, modal chi tiết + form, CRUD + Xuất bản (ADMIN/OWNER). (Đã xác minh trong `FtNews.tsx`).
- B3 "📢 Thông báo mới": dải 3 tin published mới nhất trên FtOverview + Dashboard; badge "mới" theo `localStorage['giapha_news_read_<ftId>']`. (Đã xác minh trong `FtOverview.tsx` & `Dashboard.tsx`).

## C — Sự kiện (nâng cấp FtEvents) [DONE]
- C1 DTO events: `eventType ∈ FAMILY_MEETING|MEMORIAL|CELEBRATION|OTHER` + `customType?` (thêm cột), `eventDate`, `location`, `title`, `description`. (Đã xác minh trong `content.dto.ts` & `schema.prisma`).
- C2 `FtEvents.tsx` bản cũ: LunarDatePicker, MapPin địa điểm, nhóm Sắp diễn ra/Đã diễn ra, icon theo loại, modal chi tiết, CRUD ADMIN/OWNER. (Đã xác minh trong `FtEvents.tsx`).

## D — Tích hợp & kiểm thử [DONE]
- D1: Route + nav "Tin tức", "Sự kiện" (Đã xác minh trong `App.tsx` & `FtLayout.tsx`).
- D2: Bộ kiểm thử tự động `backend/test/content-milestones-audit.ts` (9/9 PASS 100%):
  - D2.1. Milestone RBAC: VIEWER/EDITOR 403, ADMIN/OWNER 201/200.
  - D2.2. Milestone Tenant Isolation: Cross-tree list hidden, PUT/DELETE 404.
  - D2.3. News Draft Privacy: VIEWER/EDITOR/Anonymous không thấy draft; ADMIN/OWNER thấy.
  - D2.4. News Publish Workflow: Endpoint publish cập nhật cờ DB và hiển thị cho VIEWER.
  - D2.5. News Modification RBAC: EDITOR và VIEWER cố sửa/xóa/xuất bản nhận 403 Forbidden.
  - D2.6. Event RBAC & customType: OTHER + customType lưu trữ chính xác, EDITOR/VIEWER bị chặn 403.
  - D2.7. Event Tenant Isolation: Thao tác sự kiện chéo cây nhận 404, không rò rỉ dữ liệu.
  - D2.8. Lunar Date Accuracy: Xác minh với mốc thiên văn (Tết 2026, Rằm tháng Giêng 2026, Tết 2025).
  - D2.9. Database State Verification: Xác minh trực tiếp tính toàn vẹn bản ghi và quan hệ trong PostgreSQL.
- D3: Cập nhật CHANGELOG + README đầy đủ.
