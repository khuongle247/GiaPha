# Kế Hoạch: Gán Vị Trí Khi Tạo Nhân Vật & Tự Liên Kết Tài Khoản Phả Hệ (Person Positioning & Self-Claiming)

## 1. Vấn Đề Hiện Tại & Phân Tích

### 1.1. Hiện tượng người dùng gặp phải
1. **Khi tạo nhân vật mới (trong trang Quản trị Nhân vật `/persons`)**:
   - Form hiện tại chỉ có các trường thông tin cơ bản: Tên, Họ, Giới tính, Ngày sinh, Ngày mất, Tiểu sử.
   - **Hoàn toàn không có lựa chọn vị trí / quan hệ** (ví dụ: "Con của ai?", "Vợ/chồng của ai?").
   - Kết quả: Nhân vật tạo ra bị cô lập, không có quan hệ huyết thống hay hôn phối với ai trên cây, khiến người dùng cảm giác nhân vật không xuất hiện đúng vị trí trên cây gia phả.
2. **Tài khoản cá nhân (như tài khoản Minh Nguyễn `minh@nguyen.vn`)**:
   - Khi đăng nhập vào cây gia phả của mình hoặc tham gia cây, tài khoản của Minh Nguyễn có `personId: null` (chưa liên kết với bất kỳ node nhân vật nào trên cây).
   - Trong giao diện (ở mục Hồ sơ bản thân góc dưới bên trái hoặc trên cây/danh bạ), **không có chỗ nào cho phép người dùng tự gán mình là ai trên cây**, hoặc **tự tạo nhân vật cho bản thân và chọn mình là con của ai**.
   - Chủ cây (`OWNER`) trong bảng Quản lý phân quyền thành viên cũng chưa có công cụ trực tiếp để gán/gỡ nhân vật cho tài khoản thành viên.

---

## 2. Giải Pháp Đề Xuất (Architecture & UI/UX Solution)

### 2.1. Backend
1. **Mở rộng API Tạo & Sửa Nhân vật (`POST/PUT /family-trees/:ftId/persons`)**:
   - `CreatePersonDto`: Hỗ trợ `parentId?: string` (cha/mẹ) và `spouseId?: string` (vợ/chồng), `claimForMe?: boolean`.
   - Nếu có `parentId`: Tạo tự động quan hệ `PARENT_CHILD` (BIOLOGICAL) và tính `generation = parent.generation + 1`.
   - Nếu có `spouseId`: Tạo tự động quan hệ `SPOUSE` và gán `generation = spouse.generation`.
   - Nếu có `claimForMe === true`: Tự động gắn nhân vật vừa tạo vào tài khoản của người tạo (`FamilyTreeMember.personId = person.id`), đổi trạng thái nhân vật thành `CLAIMED`.
   - `UpdatePersonDto`: Hỗ trợ cập nhật/thay đổi `parentId?: string | null` để đổi cha/mẹ cho nhân vật khi sửa.
2. **API Tự gán hồ sơ thành viên (`POST /family-trees/:ftId/claim`)**:
   - Cho phép thành viên hiện tại:
     - **Cách 1 (Nhận nhân vật có sẵn)**: Gửi `{ personId: string }` -> Kiểm tra nhân vật thuộc cây và chưa bị ai nhận (`UNCLAIMED`), gán `FamilyTreeMember.personId = personId` và `Person.accountStatus = 'CLAIMED'`.
     - **Cách 2 (Tạo mới và nhận)**: Gửi `{ createPerson: CreatePersonDto }` -> Tạo nhân vật trên cây (chọn con của ai hoặc vợ chồng ai) và gắn ngay vào tài khoản.
3. **API Phân quyền gán nhân vật của Chủ cây (`PATCH /family-trees/:ftId/members/:memberId/link-person`)**:
   - Quyền: Chỉ `OWNER` và `ADMIN`.
   - Body: `{ personId: string | null }`.
   - Cho phép gán bất kỳ nhân vật nào chưa nhận cho thành viên, hoặc gỡ liên kết (`personId: null`).

### 2.2. Frontend UI/UX
1. **Modal Thêm / Sửa Nhân Vật (`FtPersons.tsx` & `FtTree.tsx`)**:
   - Thêm phần **"Vị trí trong cây gia phả"**:
     - Lựa chọn 1: **"Con của ai?"** -> Dropdown chọn Cha/Mẹ trong cây (hiển thị Họ tên + Đời).
     - Lựa chọn 2: **"Vợ / chồng của ai?"** -> Dropdown chọn phối ngẫu trong cây.
     - Lựa chọn 3: **"Người mở đầu thế hệ (Thủy tổ / Đời 1)"** -> Độc lập, không có quan hệ cấp trên.
   - Thêm checkbox:
     - **"Gán nhân vật này là hồ sơ của tôi (Tôi là nhân vật này)"** (hiển thị khi tài khoản hiện tại chưa có liên kết trên cây).
2. **Modal Hồ Sơ Cá Nhân (Góc Dưới Bên Trái `FtLayout.tsx`)**:
   - Bổ sung mục **"Vị trí của bạn trên cây gia phả"**:
     - Nếu đã liên kết: Hiển thị thẻ xanh *"Đã liên kết với: [Họ Tên] (Đời X · Con của: [Tên Cha/Mẹ])"*.
     - Nếu chưa liên kết: Hiển thị thông báo màu vàng *"Bạn chưa có vị trí trên cây này"*, kèm 2 nút:
       - `[Chọn nhân vật có sẵn trên cây]`: Mở modal chọn nhân vật chưa ai nhận.
       - `[Tạo hồ sơ của tôi trên cây]`: Mở form nhập nhanh tên, giới tính, và chọn "Con của ai?".
3. **Trang Quản trị Nhân vật (`FtPersons.tsx` - Tab 2: Phân quyền tài khoản)**:
   - Cột "Node liên kết trên cây":
     - Nếu chưa liên kết: Có nút/dropdown **"Gán nhân vật"** để OWNER chọn nhanh nhân vật trên cây gán cho thành viên đó.
     - Nếu đã liên kết: Có nút **"Gỡ liên kết"** để chuyển lại thành `UNCLAIMED`.

---

## 3. Kế Hoạch Triển Khai Chi Tiết (Implementation Steps)

### Bước 1: Backend Implementation
- `backend/src/modules/persons/dto/person.dto.ts`: Bổ sung `spouseId?: string`, `claimForMe?: boolean` vào `CreatePersonDto`, `parentId?: string | null` vào `UpdatePersonDto`.
- `backend/src/modules/persons/persons.service.ts`: Xử lý `spouseId`, `claimForMe` trong `create()` và cập nhật `parentId` trong `update()`.
- `backend/src/modules/memberships/memberships.controller.ts` & `memberships.service.ts`:
  - Thêm endpoint `POST /family-trees/:ftId/claim`.
  - Thêm endpoint `PATCH /family-trees/:ftId/members/:memberId/link-person`.

### Bước 2: Frontend Layout & Profile Editor (`FtLayout.tsx`)
- Tích hợp mục "Vị trí của bạn trên cây" trong Modal Hồ sơ bản thân.
- Hỗ trợ chọn claim nhân vật có sẵn hoặc tạo mới gắn làm con của ai.

### Bước 3: Frontend Person Management (`FtPersons.tsx` & `FtTree.tsx`)
- Bổ sung chọn Cha/Mẹ (`parentId`) và Vợ/Chồng (`spouseId`) khi thêm nhân vật.
- Bổ sung công cụ gán / gỡ nhân vật cho thành viên trong Tab "Phân quyền tài khoản".

### Bước 4: Automated Testing & Verification
- Viết test suite `backend/test/person-position-claim-audit.ts` kiểm thử:
  1. Tạo nhân vật có chọn `parentId` -> sinh quan hệ huyết thống đúng và thế hệ chuẩn.
  2. Tạo nhân vật có chọn `spouseId` -> sinh quan hệ hôn phối đúng.
  3. Tạo nhân vật có chọn `claimForMe` -> tự động gắn tài khoản.
  4. API `POST /claim` thành công gán node cho tài khoản.
  5. API `PATCH /link-person` của OWNER gán/gỡ node chuẩn xác.
- Chạy toàn bộ các test suite hồi quy (Security, Content, Tree interaction).
- Cập nhật tài liệu `CHANGELOG.md` và `walkthrough.md`.
