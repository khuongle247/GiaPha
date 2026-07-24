# Kế Hoạch: Sửa Lỗi Đăng Nhập, Hiển Thị Font Chữ & Thiết Kế Lớp Nền SaaS (UI/UX Bugfix Plan)

> Thư mục: `docs/plans/`
> Trạng thái: **Chờ duyệt**
> Người thực hiện: AI (Frontend Engineer & UI/UX Designer)

## 1. Goal
Giải quyết triệt để 3 vấn đề người dùng báo cáo:
1. Sửa lỗi đăng nhập trả về HTTP 500 (`Unknown authentication strategy "local"`).
2. Sửa lỗi hiển thị font chữ tiêu đề tiếng Việt bị rời rạc, khoảng cách xa chữ dấu (`Kế ' t Nô ' i Nguô ' n Cội`).
3. Khắc phục nền trắng đơn điệu bằng giải pháp lưới điểm (dot-grid pattern) cao cấp phong cách Vercel/Linear.

## 2. Input
- File Controller xác thực: [auth.controller.ts](file:///d:/Du_An/GiaPha/giapha/backend/src/modules/auth/auth.controller.ts)
- File style chính: [index.css](file:///d:/Du_An/GiaPha/giapha/frontend/src/index.css)

## 3. Output
- Sửa lỗi đăng nhập thành công.
- Font chữ hiển thị liền mạch, tinh xảo.
- Giao diện nền có chiều sâu họa tiết dot-grid cao cấp cho cả Light và Dark mode.
- Cập nhật nhật ký thay đổi trong `logs/CHANGELOG.md`.

## 4. How to do

### 4.1 Sửa Lỗi Đăng Nhập (HTTP 500)
* **Vấn đề**: Route `/auth/login` được gán `@UseGuards(LocalAuthGuard)`, gọi Passport Local Strategy. Tuy nhiên, dự án không khai báo/cài đặt Local Strategy, trong khi hàm `authService.login` đã tự động đối khớp mật khẩu thủ công bằng `bcrypt` và Prisma.
* **Giải pháp**: Xóa bỏ `@UseGuards(LocalAuthGuard)` khỏi endpoint `login` trong [auth.controller.ts](file:///d:/Du_An/GiaPha/giapha/backend/src/modules/auth/auth.controller.ts). Việc này giúp chạy trực tiếp logic đăng nhập an toàn của `AuthService` mà không bị chặn bởi passport-local bị khuyết.

### 4.2 Sửa Lỗi Spacing Font Chữ Tiêu Đề
* **Vấn đề**: Tiêu đề sử dụng font `Playfair Display` (serif) không hỗ trợ tốt tiếng Việt unicode trên một số trình duyệt, dẫn đến việc trình duyệt render các ký tự có dấu bằng font fallback gây cách xa dấu rời rạc.
* **Giải pháp**: Đổi font tiêu đề (`--font-heading`) sang **Inter** đồng bộ với font chữ nội dung (`--font-body`). Font chữ không chân (sans-serif) tối giản này vừa giúp hiển thị tiếng Việt hoàn hảo 100%, vừa đúng tinh thần thiết kế tối giản, cao cấp của Vercel/Linear.

### 4.3 Thiết Kế Lớp Nền Cao Cấp (Dot-grid Pattern)
* **Giải pháp**: Nâng cấp thuộc tính nền của `body` trong [index.css](file:///d:/Du_An/GiaPha/giapha/frontend/src/index.css) sử dụng `radial-gradient` để tạo họa tiết **lưới chấm mịn (dot-grid matrix)**:
  * *Light mode*: Lưới chấm xám siêu mảnh (opacity 3% - 4%) trên nền trắng/sáng.
  * *Dark mode*: Lưới chấm sáng mờ (opacity 1.5% - 2%) trên nền tối.
* Cách làm này giúp giao diện có chiều sâu, loại bỏ cảm giác phẳng đơn điệu và tăng tính thẩm mỹ cao cấp của sản phẩm SaaS.
