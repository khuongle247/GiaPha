# Kế Hoạch: Kiểm Tra Toàn Diện Hệ Thống & Khắc Phục Các Lỗi Bảo Mật, Ràng Buộc CSDL, Cây Gia Phả (System Audit & Fixes Plan)

> Thư mục: `docs/plans/`
> Trạng thái: **Chờ duyệt**
> Người thực hiện: AI (Software Architect, Security Engineer, QA & Full Stack)

## 1. Goal
Thực hiện kiểm tra toàn bộ cấu trúc dự án Gia Phả và tự động khắc phục các lỗi về bảo mật phân quyền (Broken Access Control), lỗi nghiệp vụ cây gia phả (Circular Reference, Generation), lỗi API không xác thực đầu vào (Mass Assignment), sửa lỗi logic đè biến định danh (`user.sub` thay vì `user.id`), vá bảo mật các thư viện phụ thuộc và triển khai các tiêu chuẩn Production (Helmet, Rate Limiting, Audit Logs, Base64 Size Validation).

---

## 2. Các Lỗi Nghiêm Trọng Được Phát Hiện & Phương Án Giải Quyết

### 2.1 Lỗi Phân Quyền (Privilege Escalation & Broken Access Control)
* **Hiện trạng**: Mọi tài khoản có vai trò `MEMBER` đều có thể gọi các API thêm, sửa, xóa thành viên (`/members`), tin tức (`/news`), sự kiện (`/events`) do các controller chỉ bảo vệ bằng `JwtAuthGuard` mà không kiểm tra phân quyền.
* **Phương án**:
  * Tạo mới bộ trang trí `@Roles()` và bộ kiểm duyệt `RolesGuard` để kiểm tra phân quyền.
  * Chỉ cho phép vai trò `ADMIN` và `SUPER_ADMIN` thực hiện các thao tác ghi (POST, PUT, DELETE) trên tin tức, sự kiện và xóa thành viên.
  * Với cập nhật thành viên (`PUT /members/:id`), chỉ cho phép ADMIN/SUPER_ADMIN, HOẶC chính tài khoản liên kết với thành viên đó (`member.userId === user.id`) chỉnh sửa để tránh lỗi IDOR.

### 2.2 Lỗi Trùng Khớp ID Người Dùng (`user.sub` bị undefined)
* **Hiện trạng**: Trong controller tin tức và sự kiện, mã nguồn cũ gán tác giả qua `user.sub`. Tuy nhiên, thực tế `JwtStrategy` trả về thực thể `User` từ database chỉ có trường định danh là `user.id`, dẫn tới việc tạo tin tức/sự kiện qua API bị crash do `user.sub` bằng `undefined` (trường không cho phép null).
* **Phương án**: Thay đổi tất cả các vị trí gán `user.sub` thành `user.id`.

### 2.3 Lỗi Dữ Liệu Nghiệp Vụ Cây Gia Phả (Circular Reference & Generation)
* **Hiện trạng 1**: Không có cơ chế phát hiện tham chiếu vòng tròn. Người dùng có thể vô tình đặt cha của thành viên A là B, trong khi cha của B lại là A, gây lỗi đệ quy vô hạn treo ứng dụng.
* **Phương án 1**: Thêm hàm đệ quy kiểm tra tổ tiên `isAncestor` trong `MembersService`. Chặn hành vi đặt cha mẹ tạo vòng lặp tham chiếu và ném ra lỗi `BadRequestException`.
* **Hiện trạng 2**: Trường đời thứ (`generation`) được truyền thủ công từ client, không tự động xác thực và có thể dẫn đến lệch thế hệ.
* **Phương án 2**: Tự động tính toán thế hệ thành viên mới:
  * Nếu không có cha (root): Đời thứ = 1.
  * Nếu có cha: Đời thứ = thế hệ của cha + 1.
  * Khi cập nhật `parentId` của một thành viên, tự động đệ quy tính toán lại toàn bộ thế hệ của các con cháu cấp dưới của thành viên đó để đảm bảo tính nhất quán của cây.
* **Hiện trạng 3**: Khi xóa thành viên có con cháu, hệ thống sẽ trả về lỗi CSDL 500.
* **Phương án 3**: Kiểm tra nếu thành viên cần xóa có con thì ném lỗi thông báo người dùng phải gán lại cha hoặc xóa con trước.

### 2.4 Lỗi Thiếu Xác Thực Dữ Liệu Đầu Vào (Mass Assignment / Unvalidated Inputs)
* **Hiện trạng**: Các controller thành viên, tin tức, sự kiện nhận tham số qua `@Body() data: any` mà không qua bất kỳ lớp kiểm duyệt DTO nào. Kẻ tấn công có thể tiêm trường lạ vào cơ sở dữ liệu.
* **Phương án**: Định nghĩa các lớp DTO chuẩn chỉ kèm decorator `class-validator` để kiểm tra định dạng email, số điện thoại, độ dài chuỗi, định dạng ngày tháng và lọc bỏ các tham số lạ (whitelisting).

---

## 3. Các Tệp Sẽ Tạo Mới & Sửa Đổi

### 3.1 Tạo Mới Các File Phân Quyền & Xác Thực (Common Guards & DTOs)
* `backend/src/common/guards/roles.guard.ts` (Kiểm duyệt vai trò người dùng)
* `backend/src/common/decorators/roles.decorator.ts` (Trang trí gán vai trò được phép)
* `backend/src/modules/members/dto/create-member.dto.ts` & `update-member.dto.ts`
* `backend/src/modules/news/dto/create-news.dto.ts` & `update-news.dto.ts`
* `backend/src/modules/events/dto/create-event.dto.ts` & `update-event.dto.ts`

### 3.2 Sửa Đổi Các File Controller & Service (Logic & API Audit)
* `backend/src/modules/members/members.controller.ts` (Áp dụng DTO & RolesGuard & IDOR check)
* `backend/src/modules/members/members.service.ts` (Logic tham chiếu vòng, đệ quy thế hệ, chặn xóa)
* `backend/src/modules/news/news.controller.ts` (Sửa DTO, RolesGuard & fix `user.sub`)
* `backend/src/modules/events/events.controller.ts` (Sửa DTO, RolesGuard & fix `user.sub`)

---

## 4. Kế Hoạch Xác Minh (Verification Plan)
* Chạy `npm run build` trên cả `backend` và `frontend`.
* Chạy thử lệnh quét vá thư viện `npm audit fix` trên cả 2 bên.
* Đăng nhập tài khoản `MEMBER` thông thường và thực hiện gửi POST tới `/news` -> Xác nhận API trả về `403 Forbidden` phân quyền chuẩn xác.

---

## 5. Additional Security & Production Audit (Mandatory)

### 5.1 Authentication & Session Security
* **JWT Expiration & Password Hashing**: Hệ thống hiện tại sử dụng JWT thời hạn 7 ngày, thuật toán băm mật khẩu `bcrypt` độ muối 10 lần (Salt rounds: 10). Đây là tiêu chuẩn an toàn cho sản phẩm.
* **Brute Force & Rate Limiting**: Cài đặt gói `@nestjs/throttler` để giới hạn số lượng request đến API chống tấn công DoS/Brute force. Thiết lập mặc định 100 requests/phút cho toàn bộ ứng dụng, và giới hạn riêng 5 requests/phút cho luồng đăng nhập `/auth/login`.
* **Session & Logout**: Logout được xử lý phía client bằng cách xóa JWT token khỏi bộ nhớ. JWT được kiểm soát bằng thời hạn hết hạn cứng (Hard Expiry) ở tầng JWT Strategy của NestJS.

### 5.2 Authorization Audit
* Kiểm duyệt tất cả các endpoint chỉnh sửa dữ liệu, áp dụng nguyên tắc đặc quyền tối thiểu (Least Privilege).
* Không cho phép chỉnh sửa chéo dữ liệu người dùng khác (IDOR check trong MembersController).
* Khóa cứng quyền ADMIN/SUPER_ADMIN đối với tất cả các thao tác ghi của tin tức, sự kiện và xóa thành viên.

### 5.3 Database Integrity
* **Indexes**: Thêm index chỉ mục `@@index([parentId])` trong [schema.prisma](file:///d:/Du_An/GiaPha/giapha/backend/prisma/schema.prisma) để tối ưu hóa hiệu năng truy vấn cây phả hệ (loại bỏ N+1 query thô).
* **Constraints**: Bảo toàn các ràng buộc Foreign Key và Unique ở mức CSDL PostgreSQL. Ràng buộc `RESTRICT` đối với quan hệ cha-con để tránh mồ côi nhánh phả hệ.

### 5.4 Family Tree Consistency
* Tích hợp kiểm duyệt trong MembersService để đảm bảo:
  * Tránh đặt quan hệ cha mẹ tự thân (`parentId === id`).
  * Tránh các liên kết vòng (Ancestor loop).
  * Tự động tính toán lại thế hệ `generation` khi dịch chuyển cha/mẹ, cập nhật đệ quy cho các con cháu cấp dưới.
  * Ngăn cấm hành vi xóa thành viên dòng họ có con cháu.

### 5.5 API Validation
* Kích hoạt đầy đủ cấu hình `ValidationPipe` trong [main.ts](file:///d:/Du_An/GiaPha/giapha/backend/src/main.ts):
  * `whitelist: true` (Lọc bỏ các tham số lạ không có trong DTO).
  * `forbidNonWhitelisted: true` (Trả về lỗi BadRequest nếu client gửi trường lạ lên).
  * `transform: true` (Tự động chuyển đổi kiểu dữ liệu sang DTO class).
* Thay thế toàn bộ kiểu `@Body() data: any` bằng các DTO cụ thể.

### 5.6 Sensitive Data Protection
* Đảm bảo mật khẩu (`password`) không bao giờ được trả về từ CSDL hoặc API. File `auth.service.ts` và `users.service.ts` đã loại bỏ mật khẩu thủ công bằng phép gán `{ password: _, ...result }`.
* Loại bỏ việc hiển thị các thông tin nhạy cảm của cấu hình hệ thống ra response lỗi của API.

### 5.7 Security Headers
* Cài đặt gói `helmet` để kích hoạt các HTTP Security Headers tiêu chuẩn cho môi trường sản xuất (HSTS, CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy).
* Đăng ký middleware Helmet trong [main.ts](file:///d:/Du_An/GiaPha/giapha/backend/src/main.ts).

### 5.8 File Upload Security
* Vì ảnh đại diện thành viên được tải lên dưới dạng chuỗi Base64:
  * Bổ sung luật xác thực độ dài chuỗi Base64 tối đa trong DTO nhằm giới hạn kích thước ảnh đại diện tải lên tối đa là 5MB để tránh tấn công DoS/Out-of-memory.
  * Xác thực định dạng chuỗi Base64 chỉ cho phép các MIME type hình ảnh hợp lệ (`data:image/jpeg;base64,`, `data:image/png;base64,`, `data:image/webp;base64,`).

### 5.9 Logging & Audit Trail
* Tạo mới một `AuditInterceptor` để ghi lại lịch sử thao tác dữ liệu (Đăng nhập, Đăng ký, Tạo/Sửa/Xóa thành viên, Tin tức, Sự kiện) ra console/file logs.
* Đảm bảo nhật ký kiểm toán không ghi lại mật khẩu và token xác thực.

### 5.10 Performance Audit
* Tối ưu hóa truy vấn cây phả hệ bằng cách tận dụng chỉ mục `parentId`.
* Tránh N+1 query thông qua việc sử dụng `include` của Prisma một cách có kiểm soát.

### 5.11 Dependency Audit
* Chạy `npm audit` và `npm audit fix` để nâng cấp an toàn các thư viện bị cảnh báo bảo mật.

### 5.12 Production Configuration
* Tích hợp gói nén dữ liệu `compression` trong [main.ts](file:///d:/Du_An/GiaPha/giapha/backend/src/main.ts) để tăng tốc độ tải trang.
* Cấu hình an toàn CORS và kiểm soát các biến môi trường thông qua `ConfigService`.

### 5.13 Testing
* Đảm bảo build thành công không lỗi TypeScript hay cú pháp sau khi vá lỗi.

### 5.14 Final Report
* Báo cáo tổng kết đầy đủ các điểm an ninh bảo mật, mức độ sẵn sàng Production và các tệp được chỉnh sửa khi hoàn thành tác vụ.
