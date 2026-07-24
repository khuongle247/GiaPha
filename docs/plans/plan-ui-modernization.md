# 🎨 Kế Hoạch: Hiện Đại Hóa Giao Diện Toàn Diện (UI/UX Modernization Plan)

> Thư mục: `docs/plans/`
> Trạng thái: **Chờ duyệt**
> Người thực hiện: AI (Frontend Engineer & UI/UX Designer)

## 1. Phân Tích Hiện Trạng & Khảo Sát Công Nghệ

### 1.1 Khảo sát Công nghệ (Framework & Package Manager)
* **Frontend Framework**: React 18 kết hợp với Vite (TypeScript).
* **Package Manager**: sử dụng `npm` (dựa trên tệp `package-lock.json`).
* **Trạng thái Thư viện**:
  * Đã cài đặt: `tailwindcss` (v3), `lucide-react`, `clsx`, `tailwind-merge`, `class-variance-authority`.
  * Chưa cài đặt: `framer-motion` (hiệu ứng chuyển động), `@radix-ui` primitives, `tailwindcss-animate` (hoạt ảnh của shadcn).

### 1.2 Ý tưởng Thiết kế (Design Language)
* **Phong cách chính**: Tối giản kiểu Apple kết hợp với giao diện SaaS hiện đại của Vercel & Linear.app.
* **Màu sắc**: Sử dụng các tone màu trung tính sang trọng (Slate/Zinc) làm nền tảng, giữ lại sắc Vàng Mai (`var(--color-mai)`) và Xanh Sông Nước (`var(--color-river)`) làm điểm nhấn thương hiệu (accent colors).
* **Bố cục**: Sử dụng hệ lưới 8px tiêu chuẩn, bo góc lớn (`rounded-2xl` cho card, `rounded-xl` cho button), đổ bóng nhẹ (soft shadows), kết hợp chất liệu kính mờ (glassmorphism) và các đường viền mảnh `1px`.
* **Dark Mode**: Hỗ trợ đầy đủ Dark Mode toàn diện dựa trên class `dark` của Tailwind.

---

## 2. Các Thay Đổi Đề Xuất

### 2.1 Cài Đặt Thư Viện Bổ Sung
Cài đặt tự động qua `npm`:
* `framer-motion` (cho các hoạt ảnh mượt mà).
* `tailwindcss-animate` (hỗ trợ hoạt ảnh cho các component tối giản).
* Các Radix UI Primitives (để xây dựng các component tối giản chất lượng như Dialog, Dropdown, Select, Tabs, v.v.).

### 2.2 Nâng Cấp Hệ Thống Style (Design System)
#### [MODIFY] [tailwind.config.js](file:///d:/Du_An/GiaPha/giapha/frontend/tailwind.config.js)
* Cập nhật cấu hình hỗ trợ chế độ Dark Mode dựa trên class.
* Định nghĩa thêm các màu sắc semantic (`background`, `foreground`, `card`, `border`, `primary`, `accent`, v.v.) kết nối trực tiếp với biến CSS.
* Cập nhật các keyframes và animations (fade-in, slide-in, accordion, v.v.).

#### [MODIFY] [index.css](file:///d:/Du_An/GiaPha/giapha/frontend/src/index.css)
* Khai báo hệ thống biến CSS cho cả 2 chế độ `:root` (Light Mode) và `.dark` (Dark Mode) theo quy chuẩn tối giản Vercel/Apple.
* Tách biệt các class utility, tối ưu hóa các hiệu ứng chuyển động mặc định.

### 2.3 Xây Dựng Component Tái Sử Dụng & Layout
#### [NEW] [cn.ts](file:///d:/Du_An/GiaPha/giapha/frontend/src/utils/cn.ts)
* Tạo hàm tiện ích `cn` kết hợp `clsx` và `tailwind-merge` để viết class Tailwind động.

#### [NEW] [ThemeToggle.tsx](file:///d:/Du_An/GiaPha/giapha/frontend/src/components/ThemeToggle.tsx)
* Tạo nút chuyển đổi chế độ Sáng/Tối với hiệu ứng xoay icon mượt mà.

#### [MODIFY] [Layout.tsx](file:///d:/Du_An/GiaPha/giapha/frontend/src/components/Layout.tsx)
* Thiết kế lại Header dạng thanh kính mờ (glassmorphism backdrop-blur) cố định trên cùng, đường viền mảnh phía dưới.
* Tích hợp ThemeToggle vào góc phải.
* Nâng cấp Footer tối giản hơn, hỗ trợ tốt cho cả nền sáng và tối.

### 2.4 Hiện Đại Hóa Các Trang Giao Diện (Pages)
* **[MODIFY] [Home.tsx](file:///d:/Du_An/GiaPha/giapha/frontend/src/pages/Home.tsx)**:
  * Biến đổi Hero Section thành giao diện tối giản, sử dụng gradient tinh tế và hiệu ứng chữ chuyển động của Framer Motion.
  * Thiết kế lại các thẻ thống kê dạng Dashboard gọn gàng, bổ sung khung xương tải dữ liệu (skeleton loading).
* **[MODIFY] [Members.tsx](file:///d:/Du_An/GiaPha/giapha/frontend/src/pages/Members.tsx)**:
  * Thiết kế lại lưới danh sách thành viên với các thẻ card có chiều sâu và hiệu ứng hover nhẹ nhàng.
  * Nâng cấp các thanh tìm kiếm, bộ lọc và nút thêm mới thành viên.
  * Hiện đại hóa form nhập liệu và Modal chi tiết thành viên dạng Pop-up kính mờ cao cấp.
* **[MODIFY] [FamilyTree.tsx](file:///d:/Du_An/GiaPha/giapha/frontend/src/pages/FamilyTree.tsx)**:
  * Nâng cấp giao diện cây phả hệ với các đường liên kết mảnh tinh xảo.
  * Thêm hiệu ứng co giãn (expand/collapse) mượt mà bằng Framer Motion.
  * Hiện đại hóa các thẻ node thành viên (avatar tròn, viền mảnh chuyển sắc theo giới tính).
* **[MODIFY] [News.tsx](file:///d:/Du_An/GiaPha/giapha/frontend/src/pages/News.tsx) & [Events.tsx](file:///d:/Du_An/GiaPha/giapha/frontend/src/pages/Events.tsx)**:
  * Chuyển đổi giao diện sang dạng dòng thời gian (timeline) và bảng tin tối giản phong cách Linear.app.
  * Tích hợp các modal viết tin tức/thêm sự kiện mượt mà cho tài khoản Admin.
* **[MODIFY] [Login.tsx](file:///d:/Du_An/GiaPha/giapha/frontend/src/pages/Login.tsx) & [Register.tsx](file:///d:/Du_An/GiaPha/giapha/frontend/src/pages/Register.tsx)**:
  * Thiết kế lại form đăng nhập/đăng ký dạng card tối giản nằm giữa màn hình, các ô nhập liệu (inputs) có viền mảnh chuyển màu khi focus, thông tin lỗi hiển thị mềm mại dưới dạng alert.

---

## 3. Kế Hoạch Xác Minh (Verification Plan)
* Chạy build dự án `npm run build` để kiểm tra và sửa toàn bộ lỗi cú pháp, kiểu dữ liệu TypeScript.
* Chạy dự án ở chế độ phát triển để xác minh trực quan chất lượng thiết kế trên các kích thước màn hình khác nhau (Responsive) và chuyển đổi giao diện Sáng/Tối (Dark Mode).
