# Kế Hoạch: Kiểm Toán Chuyên Sâu Doanh Nghiệp & Tối Ưu Hóa Vận Hành (Enterprise Production Audit & Optimizations Plan)

> Thư mục: `docs/plans/`
> Trạng thái: **Chờ duyệt**
> Người thực hiện: AI (Principal Architect, DevSecOps & Security Lead)

## 1. Goal
Thực hiện kiểm toán sâu tầng doanh nghiệp (Enterprise Audit) trước khi triển khai Production để tìm kiếm và khắc phục triệt để các rủi ro hệ thống tiềm ẩn:
* Lỗi rò rỉ dữ liệu và thiết lập chuẩn mã hóa mật khẩu nâng cao (Authentication).
* Nguy cơ bất nhất dữ liệu CSDL phả hệ do các thao tác cập nhật đệ quy thế hệ chạy song song (Database Transactions).
* Quét và tự động sửa chữa/phục hồi dữ liệu phả hệ bất hợp lệ hoặc lỗi vòng lặp thừa kế trên CSDL (Self-Healing System).
* Tối ưu hóa hiệu năng render của React client bằng kỹ thuật memoize (Performance).

---

## 2. Các Phát Hiện Kiểm Toán & Giải Pháp Triển Khai

### 2.1 Củng Cố Bảo Mật Xác Thực & Đăng Ký (Authentication & Registration Security)
* **Yêu cầu độ dài mật khẩu tối thiểu (MinLength)**: Nâng giới hạn tối thiểu của mật khẩu từ 6 ký tự lên 8 ký tự trong `RegisterDto` để đạt tiêu chuẩn an toàn doanh nghiệp (Enterprise Policy), chống dò bẻ khóa mật khẩu hiệu quả hơn.
* **Tạo Endpoint Logout phía Server**: Bổ sung endpoint `POST /auth/logout` ghi nhận lịch sử phiên làm việc kết thúc của tài khoản thông qua Audit Trail, đảm bảo tính tuần tự khi người dùng đăng xuất.

### 2.2 Đảm Bảo Tính Nguyên Tử Giao Dịch CSDL (Database Transaction Integrity)
* **Bất nhất cập nhật thế hệ con cháu**: Khi cập nhật cha/mẹ, ứng dụng cập nhật thế hệ cha mẹ trước rồi chạy đệ quy cập nhật thế hệ của tất cả các con cháu. Nếu một nhánh con cháu bị lỗi cập nhật, dữ liệu sẽ bị bất nhất giữa cha và con.
* **Giải pháp**: Bao bọc toàn bộ chuỗi cập nhật cha mẹ và đệ quy thế hệ con cháu trong một **Prisma Transaction** duy nhất (`this.prisma.$transaction(...)`). Nếu bất cứ nhánh con nào lỗi, toàn bộ thao tác sẽ được rollback tự động.

### 2.3 Hệ Thống Tự Sửa Lỗi Gia Phả (Self-Healing Genealogy Database)
* **Mối đe dọa**: Các liên kết vòng lặp hoặc tự nhận làm cha mẹ có thể tồn tại sẵn trong CSDL từ các phiên bản cũ hoặc do thao tác thủ công.
* **Giải pháp**: Tích hợp interface `OnModuleInit` vào `MembersService` để tự động chạy quét CSDL ngay khi khởi động ứng dụng:
  * Phát hiện và ngắt các liên kết cha-con tự thân (`parentId === id`).
  * Phát hiện và ngắt các liên kết vòng lặp tổ tiên (Ancestor loops) bằng cách đặt `parentId = null`.
  * Quét và tự động đồng bộ lại thế hệ `generation` bị lệch so với cha mẹ thực tế.

### 2.4 Tối Ưu Hóa React Client Rendering (Performance Optimization)
* **Lọc tìm kiếm & Dựng cây phả hệ**: Các chức năng dựng cây (`buildTree(members)`) và lọc danh sách thành viên (`filteredMembers`) chạy liên tục trên mỗi lần render của component, gây giật lag (stuttering) khi gia tộc có quy mô lớn.
* **Giải pháp**: Tích hợp `useMemo` trong React để lưu bộ nhớ đệm (cache) kết quả lọc danh sách và cấu trúc cây phả hệ. Chỉ tính toán lại khi mảng gốc `members`, từ khóa tìm kiếm `search` hoặc bộ lọc thay đổi.

---

## 3. Các Tệp Sẽ Sửa Đổi (Files Modified)

### 3.1 Backend Modules (Security & Integrity)
* `backend/src/modules/auth/dto/register.dto.ts` (Nâng giới hạn mật khẩu lên tối thiểu 8 ký tự)
* `backend/src/modules/auth/auth.controller.ts` (Bổ sung route `POST /auth/logout`)
* `backend/src/modules/auth/auth.service.ts` (Thêm phương thức logout và ghi audit log)
* `backend/src/modules/members/members.service.ts` (Thực thi Prisma Transaction, bổ sung quét tự phục hồi `repairDatabaseIntegrity`)

### 3.2 Frontend Pages (Performance memoization)
* `frontend/src/pages/FamilyTree.tsx` (Memoize hàm dựng cây `buildTree`)
* `frontend/src/pages/Members.tsx` (Memoize kết quả lọc danh sách `filteredMembers`)

---

## 4. Kế Hoạch Xác Minh (Verification Plan)
* Chạy biên dịch dự án `npm run build` trên cả Backend và Frontend để kiểm soát 100% kiểu dữ liệu.
* Kiểm tra tính đúng đắn của tính năng tự vá lỗi CSDL khi ứng dụng khởi động thành công.
