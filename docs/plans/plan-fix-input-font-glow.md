# Kế Hoạch: Khắc Phục Lỗi Nhãn Nhập Liệu, Spacing Font Tiêu Đề & Làm Đẹp Nền Bằng Hiệu Ứng Ánh Sáng SaaS (UI/UX Revision Plan)

> Thư mục: `docs/plans/`
> Trạng thái: **Chờ duyệt**
> Người thực hiện: AI (Frontend Engineer & UI/UX Designer)

## 1. Goal
1. Khắc phục lỗi nhãn/icon trong ô nhập liệu (Email, Mật khẩu) bị chồng chéo, che lấp chữ placeholder ở trang Đăng nhập & Đăng ký.
2. Khắc phục triệt để lỗi chữ tiêu đề tiếng Việt bị giãn cách dấu (`Kết Nối Nguồn Cội`, `Cột Mốc Lịch Sử`...) do các class `font-serif` đang bị code cứng trong React JSX.
3. Thiết kế lại lớp nền Light mode để tăng tính thẩm mỹ cao cấp, giảm sự đơn điệu bằng cách bổ sung họa tiết lưới tọa độ (Mesh Grid) kết hợp các dải sáng ambient màu pastel (Ambient Glows) phong cách Vercel/Linear.

## 2. Input
- File css chính: [index.css](file:///d:/Du_An/GiaPha/giapha/frontend/src/index.css)
- File Layout chính: [Layout.tsx](file:///d:/Du_An/GiaPha/giapha/frontend/src/components/Layout.tsx)

## 3. Output
- Ô nhập liệu hiển thị icon và placeholder cân đối, không đè lấp lẫn nhau.
- Tiêu đề ở mọi trang hiển thị font chữ Inter sắc nét, thẳng hàng, không bị tách diacritics.
- Nền trang chủ và toàn bộ trang web hiển thị dải sáng chuyển màu mượt mà kèm lưới chỉ mảnh cao cấp.

## 4. How to do

### 4.1 Sửa Lỗi Icon Che Placeholder Nhập Liệu
* **Vấn đề**: Các class padding (`pl-11`) bị ghi đè bởi shorthand `px-4` trong class `.input-modern` do cơ chế biên dịch thứ tự CSS của Tailwind.
* **Giải pháp**: Thêm quy tắc CSS cụ thể trong [index.css](file:///d:/Du_An/GiaPha/giapha/frontend/src/index.css) để cưỡng chế padding khi kết hợp:
  ```css
  .input-modern.pl-11 {
    padding-left: 2.75rem !important;
  }
  .input-modern.pr-11 {
    padding-right: 2.75rem !important;
  }
  ```
  Cách này sửa lỗi tức thì cho cả trang đăng ký và đăng nhập mà không cần sửa code React JSX.

### 4.2 Sửa Lỗi Giãn Dấu Chữ Do font-serif Bị Cứng (Hardcoded)
* **Vấn đề**: Các thẻ tiêu đề `h1, h2, h3` trong các file React sử dụng trực tiếp class `font-serif` của Tailwind, ghi đè biến CSS của chúng ta và kích hoạt font mặc định của hệ điều hành lỗi tiếng Việt.
* **Giải pháp**: Ghi đè trực tiếp class `.font-serif` trong [index.css](file:///d:/Du_An/GiaPha/giapha/frontend/src/index.css):
  ```css
  .font-serif {
    font-family: var(--font-heading) !important;
  }
  ```
  Việc này biến đổi toàn bộ tiêu đề hardcoded `font-serif` thành font **Inter** hiện đại mà không cần can thiệp đổi class thủ công ở hàng chục file.

### 4.3 Giải Pháp Nền Trang Chủ Hiện Đại (Mesh Grid & Ambient Glows)
* **Mesh Grid**: Cập nhật nền của `body` trong [index.css](file:///d:/Du_An/GiaPha/giapha/frontend/src/index.css) kết hợp lưới chỉ mảnh 60px và lưới điểm 20px:
  ```css
  body {
    background-image: 
      linear-gradient(to right, rgba(0, 0, 0, 0.015) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(0, 0, 0, 0.015) 1px, transparent 1px),
      radial-gradient(rgba(0, 0, 0, 0.02) 1px, transparent 1px);
    background-size: 60px 60px, 60px 60px, 20px 20px;
  }
  ```
* **Ambient Glows**: Bổ sung các dải sáng gradient tròn mềm mại phía sau nội dung tại [Layout.tsx](file:///d:/Du_An/GiaPha/giapha/frontend/src/components/Layout.tsx):
  * Dải sáng xanh dương ở phía trên bên trái: `bg-blue-500/5`
  * Dải sáng hồng ở giữa bên phải: `bg-rose-500/5`
  * Dải sáng vàng mai ở phía dưới bên trái: `bg-amber-500/3`
  Các dải sáng này có độ nhòe cao (`blur-[120px]`), đảm bảo trang nhã, không gây chói mắt mà làm nền trở nên vô cùng sống động.
