# 🗺️ Kế Hoạch: Ảnh Đại Diện Thành Viên, Sửa Header & Đồng Bộ Dữ Liệu Thật

> Thư mục: `docs/plans/`
> Trạng thái: **Chờ duyệt**
> Người thực hiện: AI

## 1. Yêu Cầu & Giải Pháp

### 1.1 Sửa Lỗi Header Bị Trong Suốt
* **Vấn đề**: Class nền gradient `bg-gradient-to-r` bị class họa tiết sóng `.bg-pattern-wave` ghi đè hoàn toàn thuộc tính `background-image`, làm header bị trong suốt khi cuộn trang.
* **Giải pháp**: Tách họa tiết sóng `.bg-pattern-wave` sang một thẻ con `div` tuyệt đối (`absolute inset-0 opacity-30 pointer-events-none`) đặt trên lớp nền gradient chính.

### 1.2 Thêm Ảnh Đại Diện (Avatar) Thành Viên
* **Giải pháp lưu trữ**: Sử dụng hình ảnh mã hóa dưới dạng **Base64 string** lưu trực tiếp vào trường `avatar` trong database.
* **Frontend**:
  * Cho phép người dùng chọn file ảnh từ máy tính khi tạo hoặc sửa thông tin thành viên.
  * Giới hạn kích thước ảnh tải lên dưới 1MB ở frontend để tối ưu dung lượng DB.
  * Hiển thị avatar tròn (hoặc bo góc) tại các thẻ thành viên và các node trên cây gia phả.

### 1.3 Đồng Bộ Dữ Liệu Thật (Mock -> Real API)
* **API Client**: Tạo `frontend/src/services/api.ts` sử dụng Axios kết nối tới Backend.
* **State Store**: Tạo `frontend/src/services/authStore.ts` sử dụng Zustand để quản lý token JWT.
* **React Query**: Bọc ứng dụng trong `QueryClientProvider` ở `main.tsx`.
* **Màn hình Members & FamilyTree**: Kết nối gọi API thật từ backend (đọc, thêm, sửa, xóa thành viên).
* **Màn hình News & Events**: Gọi API thật từ backend (đọc tin tức, sự kiện).
* **Phân quyền**: Chỉnh sửa `MembersController` ở backend để cho phép khách viếng thăm (GUEST) được phép gọi API đọc thông tin thành viên (`GET /members` và `GET /members/tree`) mà không cần đăng nhập.

---

## 2. Chi Tiết Các File Sẽ Thay Đổi

### 2.1 Backend (NestJS)
* `backend/src/modules/members/members.controller.ts`: Bỏ `@UseGuards(JwtAuthGuard)` ở cấp class, chỉ áp dụng cho các API ghi (POST, PUT, DELETE).

### 2.2 Frontend (React)
* **Mới**: `frontend/src/services/api.ts` (Axios setup).
* **Mới**: `frontend/src/services/authStore.ts` (Zustand auth store).
* `frontend/src/main.tsx`: Khởi tạo React Query client.
* `frontend/src/components/Layout.tsx`: Sửa lỗi Header trong suốt.
* `frontend/src/pages/Members.tsx`: Thay thế mock data bằng `useQuery`, thêm form và tính năng upload ảnh avatar (Base64).
* `frontend/src/pages/FamilyTree.tsx`: Thay thế mock data bằng `useQuery`, hiển thị avatar nhỏ trên từng node của cây gia phả.
* `frontend/src/pages/Home.tsx`: Load thống kê động từ cơ sở dữ liệu.
* `frontend/src/pages/News.tsx` & `Events.tsx`: Load tin tức & sự kiện thật từ API.
* `frontend/src/pages/Login.tsx` & `Register.tsx`: Tích hợp gọi API đăng nhập/đăng ký.
