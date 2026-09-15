# 📋 THÔNG TIN TÀI KHOẢN MẪU (DEMO ACCOUNTS)

Tài liệu này tổng hợp toàn bộ các tài khoản mẫu có sẵn trong hệ thống Gia Phả để tiện cho việc đăng nhập, kiểm thử tính năng và phân quyền.

---

## 1. Danh Sách Tài Khoản Demo Chính (Seed Data)

Các tài khoản dưới đây được tạo tự động khi chạy lệnh `npm run db:seed` từ thư mục `backend`:

| STT | Email Đăng Nhập | Mật Khẩu | Họ và Tên | Vai Trò Nền Tảng | Gia Phả Quản Lý | Vai Trò Trong Cây | Chế Độ Cây |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | `khuong@giapha.com` | `Admin@123` | **Khương Lê** | `SUPER_ADMIN` | **Gia phả gia đình Lê A** | `OWNER` (Chủ cây) | `PRIVATE` |
| **2** | `hoa@giapha.com` | `Member@123` | **Hòa Lê** | `USER` | **Gia phả gia đình Lê B** | `OWNER` (Chủ cây) | `PUBLIC` |
| **3** | `minh@nguyen.vn` | `Member@123` | **Minh Nguyễn** | `USER` | **Gia phả họ Nguyễn bên ngoại** | `OWNER` (Chủ cây) | `FAMILY_ONLY` |

---

## 2. Chi Tiết Tính Năng & Kịch Bản Kiểm Thử Cho Từng Tài Khoản

### 👑 Tài khoản 1: `khuong@giapha.com` (Chủ gia phả & Quản trị cấp cao)
* **Mật khẩu**: `Admin@123`
* **Vị trí trên cây**: Đã liên kết với nhân vật **Quang Khương Lê** (Đời thứ 4, trạng thái `CLAIMED`).
* **Các tính năng kiểm thử nổi bật**:
  1. **Menu điều hướng**: Thấy đầy đủ tất cả các mục bao gồm **Nhân vật** (quản trị cây & phân quyền) và **Cài đặt**.
  2. **Góc trên bên trái**:
     - Tên cây hiển thị rõ ràng, tự động xuống dòng đẹp mắt không bị cắt `...`.
     - Có nút camera đổi **Ảnh đại diện / Ảnh bìa gia phả** (chỉ OWNER mới có quyền này).
  3. **Góc dưới bên trái (Hồ sơ bản thân)**:
     - Nhấn nút hình chiếc bút để cập nhật Avatar, Nghề nghiệp, Nơi ở hiện tại, Số điện thoại, Tiểu sử cá nhân.
     - Dữ liệu tự động đồng bộ vào node nhân vật của Khương trên cây gia phả.
  4. **Trang Thành viên (`/members`)**:
     - Xem danh bạ gia đình.
     - Dấu ngoặc hiển thị: `(Đời 4 · Con của: ...)`.
     - Tìm kiếm theo tên, nghề nghiệp, nơi ở.
     - Dùng bộ lọc **"Phân loại theo gia đình"** để lọc riêng từng nhánh gia đình.
     - Click vào từng thành viên để xem hồ sơ chi tiết.
  5. **Trang Quản trị Nhân vật (`/persons`)**:
     - Tab **Nhân vật trên cây**: Thêm, sửa, xóa nhân vật phả hệ.
     - Tab **Phân quyền tài khoản**: Thay đổi vai trò thành viên (`ADMIN`, `EDITOR`, `VIEWER`), xóa thành viên khỏi cây.
  6. **Trang Lời mời (`/invitations`)**: Đang có 1 lời mời gửi cho `minh@nguyen.vn` gắn với node "Cậu 2" (Văn Cường Lê).

---

### 🌿 Tài khoản 2: `hoa@giapha.com` (Chủ cây gia phả Công khai)
* **Mật khẩu**: `Member@123`
* **Gia phả quản lý**: `Gia phả gia đình Lê B` (`slug: le-b-hai-duong`)
* **Chế độ**: `PUBLIC` (Người ngoài chưa đăng nhập vẫn có thể tìm thấy và xem được cây tại trang Khám phá).
* **Các tính năng kiểm thử**:
  - Trải nghiệm giao diện và các quyền OWNER của một gia phả độc lập khác.
  - Thử nghiệm tính năng cách ly dữ liệu gia phả (Tenant Isolation): Tài khoản của Hòa không thể xem hay can thiệp vào cây `Gia phả gia đình Lê A` (chế độ PRIVATE) của Khương.

---

### ✉️ Tài khoản 3: `minh@nguyen.vn` (Khách & Chủ nhánh họ Nguyễn)
* **Mật khẩu**: `Member@123`
* **Gia phả quản lý**: `Gia phả họ Nguyễn bên ngoại` (`slug: nguyen-minh`)
* **Lời mời đang chờ**: Có lời mời tham gia cây `Gia phả gia đình Lê A` với token:
  ```text
  demo-invite-cau-2-token
  ```
* **Kịch bản kiểm thử**:
  - Đăng nhập với tài khoản này để thử nghiệm nhận lời mời tham gia cây gia phả của gia đình khác.
  - Chấp nhận lời mời để nhận vai trò `EDITOR` và liên kết với node nhân vật "Cậu 2" (Văn Cường Lê).

---

## 3. Cách Khởi Tạo Lại Dữ Liệu Mẫu (Reset Seed)

Nếu trong quá trình thao tác hoặc kiểm thử dữ liệu bị xáo trộn, bạn có thể thiết lập lại toàn bộ dữ liệu mẫu ban đầu bằng lệnh:

```bash
# Mở terminal tại thư mục backend:
cd backend
npm run db:seed
```

Lệnh trên sẽ làm mới cơ sở dữ liệu và tái tạo đúng 3 tài khoản mẫu kèm toàn bộ cây gia phả, nhân vật, quan hệ và cột mốc lịch sử ban đầu.

---

## 4. Đăng Ký Thêm Tài Khoản Mới

Bạn cũng có thể tự do tạo thêm tài khoản mới để thử nghiệm phân quyền thành viên:
1. Truy cập: [http://localhost:3000/register](http://localhost:3000/register)
2. Điền Họ tên, Email, Mật khẩu và nhấn **Đăng ký**.
3. Sau khi đăng ký, tài khoản mới có thể tự tạo cây gia phả mới của riêng mình hoặc được chủ cây khác mời tham gia.
