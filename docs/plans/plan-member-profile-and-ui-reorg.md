# Kế hoạch: Quản lý Hồ sơ Thành viên, Danh bạ Gia đình & Tái cấu trúc Giao diện Sidebar Gia phả

> Trạng thái: **CHỜ PHÊ DUYỆT (PENDING APPROVAL)**
> Cập nhật theo yêu cầu mới nhất của người dùng (2026-09-07 21:55)
> Tài liệu tham chiếu quy tắc: `docs/rules/rule_AI.md`, `AGENTS.md`.

---

## 1. Mục Tiêu & Bối Cảnh Cải Tiến

Dựa trên yêu cầu mới nhất, kiến trúc phân quyền và trải nghiệm giao diện sẽ được tổ chức lại một cách mạch lạc, phân tách rõ ràng giữa **"Trang Quản trị của Chủ Gia phả"** và **"Danh bạ Gia đình cho Mọi Người"**:

1. **Trang Nhân vật (`/persons`):** Trở thành trang quản trị chuyên sâu **CHỈ DÀNH CHO NGƯỜI TẠO CÂY (`OWNER`)**.
   - Tiếp nhận thêm các chức năng quản trị thành viên (đổi vai trò, kick thành viên, quản lý node nhân vật).
   - Ẩn khỏi thanh menu đối với các thành viên thông thường.
2. **Trang Thành viên (`/members`):** Trở thành **"Danh bạ Gia đình" mở cho TẤT CẢ thành viên** (`OWNER`, `ADMIN`, `EDITOR`, `VIEWER`):
   - Ai cũng xem được danh sách bà con trong họ.
   - Có **thanh tìm kiếm** linh hoạt (theo tên, tài khoản, quan hệ).
   - Tên thành viên có **dấu ngoặc nhận diện cội nguồn**: `(Con của: [Tên Cha / Mẹ])` — phản ánh đúng văn hóa xưng hô dòng họ Việt Nam.
   - Có **bộ lọc phân loại theo gia đình**: Chọn "Gia đình của [Tên người]", tự động lọc ra cụm gia đình hạt nhân gồm người đó, vợ/chồng và con cái.
   - Nhấn vào bất kỳ thành viên nào sẽ mở **Modal/Drawer thông tin chi tiết** (ảnh, tiểu sử, nghề nghiệp, nơi ở, vị trí trên cây).
3. **Mục "Chỉnh sửa hồ sơ bản thân" ở góc dưới bên trái Sidebar:**
   - Mỗi thành viên tự quản lý ảnh đại diện, họ tên, giới thiệu/tiểu sử, nghề nghiệp, nơi ở hiện tại của chính mình.
   - Tự động đồng bộ cập nhật vào node của họ trên cây gia phả nếu đã liên kết (`personId`).
4. **Cải tiến góc trên bên trái Sidebar:**
   - Khắc phục chữ tên gia phả dài bị cắt cụt `...` $\rightarrow$ cho phép xuống dòng tự nhiên.
   - Thêm ảnh đại diện/bìa gia phả (như hình mẫu trong card Dashboard đính kèm), chỉ Người tạo cây (`OWNER`) mới có quyền thay đổi ảnh.
5. **Cài đặt gia phả (`/settings`):** Chỉ hiển thị cho Người tạo cây (`OWNER`).
6. **Sắp xếp Navigation:** Đặt tab "Tin tức" và "Sự kiện" liền kề nhau ngay dưới "Tổng quan".

---

## 2. Ý Kiến Chuyên Môn Về Đề Xuất Dấu Ngoặc `(Con của ai)` & Lọc Gia Đình

> [!TIP]
> **Ý kiến đánh giá đề xuất của bạn:**
> 1. **Dấu ngoặc `(Con của ai)`:** Đây là một ý tưởng **CỰC KỲ XUẤT SẮC** và mang đậm bản sắc gia phả Việt Nam. Khi xem danh sách dòng họ, nhìn vào tên một người trẻ tuổi, người lớn tuổi trong họ thường hỏi: *"Cháu này là con của ai?"*. Hiển thị `Nguyễn Văn A (Con của ông Lê Văn Bình)` giúp nhận diện ngay thuộc nhánh/chi nào.
>    - *Quy tắc hiển thị đề xuất:*
>      - Nếu đã liên kết trên cây và có cha/mẹ: `Nguyễn Văn A (Con của: Lê Văn Bình)` hoặc `(Đời 4 · Con của: Lê Văn Bình)`.
>      - Nếu là cụ tổ đời 1: `(Đời 1 · Khởi lập dòng họ)`.
>      - Nếu chưa liên kết node trên cây: `(Chưa liên kết trên cây)` hiển thị màu xám mờ.
> 2. **Bộ lọc phân loại theo gia đình (Family Filter):**
>    - Một dòng họ lớn có thể có hàng chục gia đình nhỏ.
>    - Bộ lọc dropdown: `[ Tất cả gia đình | Gia đình ông Văn An | Gia đình ông Văn Bình | ... ]`.
>    - Khi chọn `Gia đình ông Văn Bình`: Danh bạ lập tức chỉ hiển thị ông Bình, vợ của ông Bình, và các con của ông Bình. Rất trực quan và tiện lợi!

---

## 3. Chi Tiết Kế Hoạch Triển Khai Kỹ Thuật

### A. Tái cấu trúc Menu Sidebar & Phân Quyền Trang (`FtLayout.tsx`)
* **Thứ tự Navigation mới:**
  1. 📊 **Tổng quan** (`/f/:ftId`) — *Mọi thành viên*
  2. 📢 **Tin tức** (`/f/:ftId/news`) — *Mọi thành viên (kế Sự kiện)*
  3. 📅 **Sự kiện** (`/f/:ftId/events`) — *Mọi thành viên (kế Tin tức)*
  4. 🌳 **Cây gia phả** (`/f/:ftId/tree`) — *Mọi thành viên*
  5. 👥 **Thành viên (Danh bạ gia đình)** (`/f/:ftId/members`) — *Mọi thành viên*
  6. 👤 **Nhân vật (Quản trị phả hệ)** (`/f/:ftId/persons`) — **CHỈ OWNER**
  7. ✉️ **Lời mời** (`/f/:ftId/invitations`) — *ADMIN & OWNER*
  8. ⚙️ **Cài đặt** (`/f/:ftId/settings`) — **CHỈ OWNER**
* **Mobile Navigation:** Áp dụng cùng bộ lọc quyền hạn (chỉ OWNER mới thấy Nhân vật và Cài đặt).

---

### B. Nâng Cấp Trang "Thành Viên" Thành "Danh Bạ Gia Đình" (`FtMembers.tsx`)
* **Phân quyền truy cập:** Mở cho tất cả mọi người (`OWNER`, `ADMIN`, `EDITOR`, `VIEWER`).
* **Thanh tìm kiếm:**
  - Input tìm kiếm tức thời theo họ tên tài khoản, họ tên node trên cây, email, nghề nghiệp hoặc nơi ở.
* **Bộ lọc phân loại theo gia đình (Family Filter):**
  - Dropdown danh sách các gia đình hạt nhân trong cây (các cặp cha/mẹ có con cái).
  - Khi người dùng chọn một gia đình: Lọc hiển thị vợ/chồng và các con cái thuộc gia đình đó.
* **Hiển thị danh sách thành viên:**
  - Card/dòng hiển thị trang trọng:
    - Avatar thành viên (ảnh đại diện hoặc chữ cái đầu).
    - Tên hiển thị + **dấu ngoặc cội nguồn**: `Tên thành viên (Con của: [Tên Cha/Mẹ])`.
    - Badge thế hệ (Đời thứ X) và vai trò (`OWNER`, `ADMIN`, `EDITOR`, `VIEWER`).
    - Nơi ở / Nghề nghiệp tóm tắt.
* **Modal / Drawer Chi Tiết Thành Viên (khi click vào một người):**
  - Nhấn vào bất kỳ thành viên nào sẽ mở bảng thông tin chi tiết:
    - Ảnh đại diện lớn.
    - Họ và tên, email (nếu được phép hiển thị).
    - Giới thiệu / Tiểu sử (`bio`).
    - Nghề nghiệp & Nơi ở hiện tại.
    - Thông tin phả hệ: Vị trí trên cây, thế hệ, Cha/Mẹ là ai, Vợ/Chồng là ai, Con cái gồm những ai.

---

### C. Chuyển Chức Năng Quản Trị Sang Trang "Nhân Vật" Cho OWNER (`FtPersons.tsx`)
* **Trang Nhân vật dành riêng cho Người tạo cây (`OWNER`):**
  - Chỉ `OWNER` mới thấy tab "Nhân vật" trên menu.
  - Quản lý toàn bộ danh sách nhân vật trên cây: Thêm nhân vật mới, sửa thông tin, xóa nhân vật.
  - Tích hợp thêm cột/thông tin quản trị tài khoản thành viên:
    - Xem nhân vật này đã được tài khoản nào nhận (claim) hay chưa.
    - Nếu đã nhận: Cho phép OWNER đổi vai trò (`ADMIN`, `EDITOR`, `VIEWER`) hoặc hủy liên kết / xóa thành viên trực tiếp tại đây.

---

### D. Mục "Hồ Sơ Bản Thân" ở Góc Dưới Bên Trái Sidebar (`FtLayout.tsx`)
* **Vị trí UI:** Đặt ở góc dưới bên trái Sidebar (ngay trên nút Dashboard).
* **Card tóm tắt:**
  - Avatar cá nhân (tròn, viền đẹp).
  - Tên của tôi, vai trò trong gia phả.
  - Nút/icon "✎ Sửa hồ sơ".
* **Modal "Hồ sơ của tôi":**
  - Đổi ảnh đại diện (FileReader base64).
  - Đổi Tên hiển thị (`fullName`).
  - Cập nhật Tiểu sử / Giới thiệu (`bio`).
  - Cập nhật Nghề nghiệp & Nơi ở hiện tại.
  - **Tự động đồng bộ:** Cập nhật đồng thời vào bảng `User` và node `Person` của chính họ trên cây gia phả (`personId`), giúp hồ sơ của họ trên cây gia phả tự động có đầy đủ ảnh, bio, nghề nghiệp.
* **Backend API:**
  - Endpoint `PATCH /users/me/profile` hoặc `PATCH /family-trees/:ftId/my-profile` cho phép mọi thành viên (kể cả VIEWER) tự sửa hồ sơ của chính mình một cách an toàn.

---

### E. Góc Trên Bên Trái Sidebar: Ảnh Đại Diện Gia Phả & Sửa Lỗi Chữ Dài (`FtLayout.tsx`)
* **Sửa lỗi chữ bị `...`:**
  - Thay thế `line-clamp-1` bằng `break-words text-sm font-bold leading-snug line-clamp-2` để tên gia phả dài xuống dòng đẹp mắt, không bao giờ bị cắt cụt.
* **Thêm ảnh gia phả (như hình mẫu Dashboard):**
  - Đặt cạnh tên gia phả ở ô chọn cây: Kích thước `w-11 h-11 rounded-xl shadow-xs border overflow-hidden`.
  - Hiển thị `coverImage` của cây; nếu chưa có, hiển thị gradient sang trọng với chữ cái Họ lớn (ví dụ "Nguyễn", "Lê") như hình bạn gửi.
* **Quyền sửa ảnh:**
  - **Chỉ Người tạo cây (`OWNER`)** mới có icon camera/bút để thay đổi ảnh bìa cây.
  - Khi OWNER click vào: Mở modal đổi ảnh đại diện gia phả.
  - Thành viên khác: Chỉ xem ảnh phóng to, không có quyền sửa.

---

## 4. Kế Hoạch Xác Minh & Kiểm Thử (Verification Plan)

1. **Kiểm thử Navigation & Phân quyền Menu:**
   - Đăng nhập `OWNER`: Thấy đầy đủ Tổng quan, Tin tức, Sự kiện, Cây, Thành viên, **Nhân vật**, Lời mời, **Cài đặt**.
   - Đăng nhập `VIEWER` / `EDITOR`: **KHÔNG THẤY** tab "Nhân vật", **KHÔNG THẤY** tab "Cài đặt". Thấy Tin tức và Sự kiện nằm kế nhau dưới Tổng quan.
2. **Kiểm thử Danh bạ Thành viên (`FtMembers.tsx`):**
   - Đăng nhập `VIEWER`: Xem được danh sách thành viên, dùng thanh tìm kiếm, dùng bộ lọc "Gia đình của...".
   - Tên thành viên hiển thị đúng dấu ngoặc `(Con của: ...)`.
   - Click vào thành viên: Mở Modal xem chi tiết đầy đủ thông tin (avatar, bio, nghề nghiệp, nơi ở).
   - Không còn các nút đổi vai trò hay kick thành viên ở trang này đối với thành viên thường.
3. **Kiểm thử Trang Quản trị Nhân vật (`FtPersons.tsx`):**
   - Chỉ `OWNER` truy cập được.
   - Có đầy đủ chức năng thêm/sửa/xóa nhân vật và quản lý liên kết thành viên.
4. **Kiểm thử Hồ sơ cá nhân (Góc dưới bên trái):**
   - Mọi thành viên tự sửa được avatar, bio, nghề nghiệp, nơi ở của chính mình.
   - Thông tin tự động đồng bộ vào node `Person` trên cây.
5. **Kiểm thử Ảnh đại diện Cây (Góc trên bên trái):**
   - Tên cây dài xuống dòng tự nhiên, không bị `...`.
   - Hiển thị ảnh bìa cây/gradient họ. Chỉ `OWNER` đổi được ảnh.
6. **Kiểm thử Hồi quy (Full Regression):**
   - Chạy toàn bộ test suites: Phase A (7/7), Phase B (5/5), Phase C.1 (9/9), Phase C.2 (8/8), Phase C.3 (10/10), Phase D (9/9).
   - `npm run build` Backend & Frontend thành công 100%.

---

## 5. Trạng Thái Triển Khai: ĐÃ HOÀN THÀNH (COMPLETED - 100% PASS)

- **Trạng thái**: ✅ **APPROVED & FULLY IMPLEMENTED**
- **Kết quả kiểm thử tự động**:
  - `backend/test/member-profile-audit.ts`: **8 / 8 PASS (100%)**
  - `backend/test/content-milestones-audit.ts`: **9 / 9 PASS (100%)**
  - `backend/test/security-audit.ts`: **7 / 7 PASS (100%)**
  - `frontend/test/tree-interaction.test.ts`: **10 / 10 PASS (100%)**
  - `backend` build (`tsc`): **PASS**
  - `frontend` build (`tsc && vite build`): **PASS**

