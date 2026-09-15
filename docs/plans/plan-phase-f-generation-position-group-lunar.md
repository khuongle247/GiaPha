# PHASE F — FINAL IMPLEMENTATION-READY PLAN

> **Document Version**: 2.0 (Hardened Architecture Review)  
> **Status**: Ready for Implementation (Awaiting Final User Review)  
> **Scope**: Generation Management, Person Position Editing, Group Join Link, Unified Family Directory, and Southern Vietnamese Lunar Memorial Calendar.

---

## 1. Current Architecture Findings

Dựa trên việc inspect toàn bộ codebase thực tế (Phase A → E):

1. **Database Schema (`prisma/schema.prisma`)**:
   - `Person`: Có sẵn `generation Int @default(1)` và `accountStatus ClaimStatus @default(UNCLAIMED)`.
   - `FamilyTree`: Có sẵn `settings Json @default("{}")` hỗ trợ lưu cấu hình mở rộng không cần migration schema.
   - `FamilyTreeMember`: Khóa ngoại `personId String? @unique` liên kết 1-1 giữa Account Member và Person Node.
   - `Relationship`: Hỗ trợ `type RelType ('PARENT_CHILD' | 'SPOUSE')`, `parentId`, `childId`, `partnerAId`, `partnerBId`, `spouseStatus SpouseStatus @default(MARRIED)`.
   - `Event`: Có sẵn `eventType String @default("OTHER")` (hỗ trợ `'MEMORIAL'`), `eventDate DateTime`, `title`, `description`, `location`.
2. **Generation Handling (`RelationshipsService.recomputeGenerations`)**:
   - Hiện tại hàm này chạy mỗi khi thêm/xóa quan hệ `PARENT_CHILD`.
   - **Lỗ hổng hiện hữu**: Khởi tạo `for (const p of persons) gens.set(p.id, 1);`. Điều này ép cứng mọi node không có cha mẹ (Root nodes) về 1. Nếu người dùng bắt đầu cây từ một nhánh ở Đời 10, thuật toán sẽ vô tình reset cụ tổ đời 10 về đời 1!
3. **Spouse Handling**:
   - `spouseStatus` là trường thuộc về quan hệ `Relationship` (`SPOUSE`), không phải thuộc tính đơn lẻ của `Person`.
   - Một người có thể có nhiều phối ngẫu (`RPartnerA`, `RPartnerB`). Giao diện `FtTree.tsx` đã hỗ trợ danh sách `relatives.spouses` và modal `+ Thêm vợ/chồng` độc lập.
4. **Privacy & Tree-Data (`RelationshipsService.treeData`)**:
   - Endpoint `/relationships/tree-data` cho phép đọc ẩn danh khi cây `PUBLIC`.
   - Đã có cơ chế `hideLiving`: Nếu cây ẩn thông tin người còn sống, `birthDate: null`, `avatar: null`.
   - Không chứa bất kỳ thông tin nhạy cảm nào về User Account (email, password, identity).
5. **Invitations & Token**:
   - `Invitation` dùng `token: randomUUID()`, nhưng chỉ hỗ trợ 1 lời mời đơn lẻ cho 1 email hoặc 1 personId, tự hết hạn và chuyển `status = 'ACCEPTED'`. Chưa có cơ chế Group Link cho nhiều người cùng tham gia.
6. **Lunar Utilities (`frontend/src/utils/lunar.ts`)**:
   - Đã có hàm `convertSolarToLunar` với bảng tra cứu thập kỷ 2020-2030, nhưng chưa có hàm ngược `convertLunarToSolar` và chưa xử lý chuẩn xác bước nhảy tháng âm (ví dụ: ngày 1 tháng âm $\to$ ngày dưới là ngày cuối tháng trước 29 hay 30 ngày).

---

## 2. Problems Found in Original Plan

Qua review và phản biện, kế hoạch ban đầu có 6 thiếu sót & mâu thuẫn lớn:

1. **Mâu thuẫn Generation Derived vs User-Defined**: Kế hoạch cũ đề xuất "nếu có `dto.generation` thì gán `p.generation = dto.generation`" nhưng không định nghĩa cách xử lý lan truyền khi có quan hệ cha-con (Ví dụ: Cha đời 10, con đời 15 thì cháu là bao nhiêu? Nếu sửa Cha từ 10 thành 12 thì con cháu có bị lệch không?).
2. **Nguy cơ xóa mất nhiều vợ/chồng khi sửa nhân vật**: Kế hoạch cũ đưa `spouseId` và `spouseStatus` vào `UpdatePersonDto`. Nếu một người có 2 vợ (A và B), khi mở form sửa và chỉ thấy 1 dropdown chọn C, hệ thống có thể vô tình xóa mất A và B.
3. **Thiếu định nghĩa ngữ nghĩa cho `parentIds`**: Chưa làm rõ `parentIds` là danh sách thay thế toàn bộ (authoritative desired set) hay danh sách thêm mới (append-only).
4. **Nhầm lẫn giữa Person và Account Member tại `FtMembers`**: Nếu gộp thô bạo Person thành Member, cấu trúc RBAC và bảo mật tenant sẽ bị phá vỡ. Cần giữ nguyên 2 thực thể ở backend và chỉ tạo view thống nhất ở frontend.
5. **Lỗ hổng bảo mật Link nhóm**: Kế hoạch cũ chưa định nghĩa entropy của token, chưa có cơ chế thu hồi (regenerate invalidate token cũ), chưa có cơ chế khóa tạm thời (toggle disabled), và chưa kiểm soát leak thông tin tại endpoint preview công khai.
6. **Thuật toán "Ngày dưới" bị giả định đơn giản hóa**: Kế hoạch cũ coi ngày dưới là `lunar.day - 1`. Phép trừ này sẽ SAI HOÀN TOÀN khi ngày mất là mùng 1 tháng Giêng hoặc mùng 1 của bất kỳ tháng âm nào (ngày dưới rơi vào ngày 29 hoặc 30 của tháng trước).

---

## 3. Final Domain Decisions

| Vấn đề | Quyết định thiết kế cuối cùng | Lý do kỹ thuật |
| :--- | :--- | :--- |
| **Generation Model** | **Hierarchical Root-Offset DAG Model (Option B mở rộng)**: Node gốc (không có cha) mang giá trị `baseGeneration` do người dùng nhập (mặc định 1). Node con có cha mẹ mang giá trị derived: $\text{generation} = \max(\text{generation cha/mẹ}) + 1$. Người dùng có thể chỉnh sửa đời của Root node, và thay đổi đó sẽ tự động lan truyền toàn bộ nhánh con cháu. | Đảm bảo tính toàn vẹn toán học của phả hệ, không tạo ra nghịch lý "con bằng đời cha" hay "con già hơn cha", đồng thời đáp ứng 100% nhu cầu "nhập nhánh từ Đời 10, con Đời 11, cháu Đời 12". |
| **Parent Editing Semantics** | **Authoritative Desired Parent Set**: `parentIds?: string[]`. Nếu truyền lên mảng mới, quan hệ cha mẹ của nhân vật sẽ được đồng bộ chính xác theo mảng này. | Cho phép cả việc thêm cha mẹ, đổi cha mẹ, và gỡ bỏ cha mẹ (trở thành Root). |
| **Spouse Editing** | **Tách biệt khỏi UpdatePersonDto**: Không đưa `spouseId` vào `UpdatePersonDto`. Mọi thao tác thêm/xóa vợ/chồng được thực hiện qua `RelationshipsService` (`POST/DELETE /relationships`) đã có sẵn. | Bảo vệ tuyệt đối quan hệ đa thê/đa phu, không bao giờ vô tình ghi đè làm mất các phối ngẫu khác. |
| **Family Directory Model** | **Unified Presentation Layer (Read-Model Merge)**: Backend giữ nguyên `Person` (Gen graph) và `FamilyTreeMember` (User Account). Frontend `FtMembers` thực hiện merge hiển thị toàn diện không trùng lặp. | Tôn trọng nguyên tắc Single Responsibility, bảo vệ RBAC, đáp ứng nhu cầu xem danh bạ toàn họ. |
| **Group Join Link** | **Cấu hình độc lập trong `FamilyTree.settings` với Token 128-bit Entropy**: Token sinh ngẫu nhiên bằng `crypto.randomBytes(16).toString('hex')`. | Ngăn chặn tấn công dò quét (brute-force), hỗ trợ thu hồi tức thì và bật/tắt an toàn. |
| **Lunar Memorial Model** | **Astronomical Julian Day Offset**: Tính ngày dưới bằng cách quy đổi ngày mất sang Julian Day Number, trừ đi 1 ngày thực tế (`JD - 1`), sau đó quy đổi ngược lại Âm lịch. | Xử lý hoàn hảo 100% các ca biên: mùng 1 đầu tháng, tháng đủ (30 ngày), tháng thiếu (29 ngày), tháng nhuận và năm nhuận. |

---

## 4. Generation Model (Quy Tắc Thế Hệ Toàn Cây)

### 4.1. Quy tắc tính toán (Invariants)
1. **Node Gốc (Root Node - không có cha mẹ trong cây)**:
   - `generation` là giá trị authoritative do người dùng thiết lập (mặc định $1$, hoặc người dùng chọn $10, 15,\dots$).
2. **Node Con (Child Node - có 1 hoặc nhiều cha mẹ)**:
   - $\text{generation}_{\text{child}} = \max_{p \in \text{Parents}}(\text{generation}_p) + 1$.
   - Khi tạo nhân vật mới:
     - Nếu đã chọn Cha hoặc Mẹ: Dropdown/Input Đời tự động hiển thị gợi ý $\max(\text{generation cha/mẹ}) + 1$.
     - Nếu người dùng tạo node độc lập (Root): Người dùng tự do nhập số Đời bất kỳ ($\ge 1$).
     - Nếu người dùng nhập số Đời cho con: Phải thỏa mãn $\text{generation}_{\text{child}} > \max(\text{generation cha/mẹ})$. Nếu nhập nhỏ hơn hoặc bằng cha mẹ, backend từ chối với lỗi `400 Bad Request`.
3. **Cơ chế lan truyền khi cập nhật (Propagation)**:
   - Khi cập nhật `generation` của một Root node (ví dụ từ 10 thành 15):
     - Hàm `recomputeGenerations()` sẽ giữ nguyên `baseGeneration` của các Root node.
     - Duyệt topologically theo các cạnh `PARENT_CHILD`, cập nhật $\text{child} = \max(\text{parents}) + 1$.
     - Toàn bộ con cháu của cụ đời 15 sẽ tự động cập nhật thành đời 16, đời 17,... một cách nhất quán và chuẩn xác.

### 4.2. Thuật toán `recomputeGenerations` sửa đổi
```ts
// Giữ nguyên generation hiện tại cho những node KHÔNG CÓ CHA MẸ
for (const p of persons) {
  const isRoot = !parents.has(p.id) || parents.get(p.id)!.length === 0;
  gens.set(p.id, isRoot ? (p.generation || 1) : 1);
}
// Lặp tính toán cho con cháu: gens.set(child, maxParentGen + 1)
```

---

## 5. Person Position Editing (Chỉnh Sửa Vị Trí Gia Phả)

### 5.1. DTO Updates
```ts
// CreatePersonDto
@IsOptional()
@IsInt()
@Min(1)
@Max(200)
generation?: number;

// UpdatePersonDto
@IsOptional()
@IsInt()
@Min(1)
@Max(200)
generation?: number;

@IsOptional()
@IsArray()
@IsString({ each: true })
parentIds?: string[]; // Authoritative desired parent set
```

### 5.2. Luồng xử lý Backend `PersonsService.update()`
1. **Kiểm tra quyền**: Chỉ `OWNER` hoặc `ADMIN` (hoặc `EDITOR` nếu trong phạm vi nhánh).
2. **Nếu `dto.parentIds !== undefined`**:
   - Lọc bỏ các ID rỗng và trùng lặp.
   - Kiểm tra tất cả `parentIds` phải thuộc cùng `familyTreeId`.
   - Giới hạn tối đa 2 cha/mẹ sinh học (`parentIds.length <= 2`).
   - **Kiểm tra chống chu trình (Cycle Prevention)**:
     - Với mỗi `parentId` mới: gọi `this.relService.wouldCreateCycle(tx, ftId, parentId, personId)`.
     - Nếu phát hiện chu trình (ví dụ: gán con/cháu làm cha mẹ): Ném ngay `BadRequestException('Không thể gán quan hệ cha mẹ vì sẽ tạo thành vòng lặp huyết thống')`.
   - **Đồng bộ quan hệ trong Transaction**:
     - Lấy danh sách quan hệ `PARENT_CHILD` hiện tại của nhân vật (`childId === personId`).
     - Tìm các quan hệ cần xóa (có trong DB nhưng không có trong `parentIds`).
     - Tìm các quan hệ cần thêm (có trong `parentIds` nhưng chưa có trong DB).
     - Xóa các quan hệ cũ và tạo các quan hệ mới.
3. **Cập nhật thông tin cơ bản & Generation**:
   - Nếu `parentIds` rỗng (trở thành Root) và có truyền `dto.generation`: cập nhật `generation = dto.generation`.
   - Nếu có cha mẹ: kiểm tra `dto.generation` (nếu có) phải lớn hơn cha mẹ.
4. **Lan truyền thế hệ**:
   - Gọi `this.relService.recomputeGenerations(tx, ftId)` để đồng bộ toàn bộ thế hệ các đời sau.
5. **Ghi Audit Trail**:
   - Ghi nhận hành động `PERSON.UPDATE_POSITION` lưu lại cha mẹ cũ và cha mẹ mới.

---

## 6. Group Join Link Security Model (Tham Gia Bằng Link Nhóm)

### 6.1. Cấu trúc dữ liệu trong `FamilyTree.settings`
```json
{
  "groupInvite": {
    "code": "a1b2c3d4e5f6789012345678abcdef01",
    "enabled": true,
    "role": "VIEWER",
    "createdAt": "2026-09-09T20:00:00.000Z",
    "updatedAt": "2026-09-09T20:00:00.000Z"
  }
}
```

### 6.2. Security Rules & Protections
1. **Token Entropy**:
   - Token được sinh bằng `crypto.randomBytes(16).toString('hex')` (32 ký tự hex, 128-bit entropy).
   - Tuyệt đối không dùng `ftId`, `slug` hay số thứ tự làm mã mời.
2. **Quyền Quản Trị**:
   - `GET /family-trees/:ftId/group-invite`: Thành viên hoạt động (`ACTIVE`) của cây có thể lấy link để chia sẻ vào nhóm gia đình.
   - `POST /family-trees/:ftId/group-invite/regenerate`: Chỉ `OWNER` hoặc `ADMIN`. Khi regenerate, **mã cũ lập tức bị hủy vĩnh viễn (invalidated)**.
   - `POST /family-trees/:ftId/group-invite/toggle`: Chỉ `OWNER` được bật/tắt tính năng link nhóm.
3. **Chống Leak Dữ Liệu (`GET /invitations/group/:code`)**:
   - Endpoint công khai (Public Preview) trước khi tham gia.
   - **Chỉ trả về**:
     ```json
     {
       "valid": true,
       "familyTree": {
         "id": "uuid",
         "name": "Gia phả họ Nguyễn",
         "coverImage": "https://..."
       },
       "memberCount": 25,
       "defaultRole": "VIEWER"
     }
     ```
   - **Tuyệt đối không trả về**: Danh sách thành viên, thông tin nhân vật, email, ngày sinh, ngày mất, hay ghi chú nội bộ.
   - Nếu `groupInvite.enabled === false`: Trả về `403 Forbidden` kèm thông báo *"Liên kết tham gia nhóm đã bị tạm khóa bởi người quản trị"*.
   - Nếu mã không tồn tại: Trả về `404 Not Found` kèm thông báo *"Mã mời nhóm không hợp lệ hoặc đã bị thay đổi"*.
4. **Chống Trùng Lặp (`POST /invitations/group/:code/accept`)**:
   - Yêu cầu đăng nhập (`JwtAuthGuard`).
   - Kiểm tra `familyTreeMember` với `userId`:
     - Nếu người dùng đã là thành viên (`ACTIVE`): Trả về `200 OK` với `{ message: 'Bạn đã là thành viên của gia phả này', alreadyMember: true, familyTreeId }` và điều hướng vào cây, không tạo duplicate row.
     - Nếu chưa là thành viên: Tạo mới `FamilyTreeMember` với `role: 'VIEWER'`, `status: 'ACTIVE'`, `personId: null`.
     - Ghi nhận Audit Log `MEMBER.JOIN_GROUP_LINK`.

---

## 7. Family Directory Model (`FtMembers.tsx`)

### 7.1. Phân định ranh giới miền (Domain Separation)
- `Person`: Node phả hệ trên cây gia phả (Genealogy Entity).
- `FamilyTreeMember`: Tài khoản người dùng có quyền đăng nhập và thao tác trên web (Security Entity).
- Liên kết giữa 2 thực thể là quan hệ 1-1 tùy chọn qua trường `FamilyTreeMember.personId`.

### 7.2. Read-Model Merge Strategy (Không N+1)
Trang `FtMembers.tsx` tải dữ liệu qua 2 API batch sẵn có:
1. `GET /family-trees/:ftId/members` (Tất cả tài khoản thành viên + person info nếu đã claim).
2. `GET /family-trees/:ftId/relationships/tree-data` (Tất cả nodes nhân vật + parentLinks + couples).

**Thuật toán Merge tại Frontend**:
```ts
// 1. Tạo Map tra cứu Member theo personId
const memberByPersonId = new Map<string, any>();
const unlinkedMembers: any[] = [];
members.forEach((m) => {
  if (m.personId) memberByPersonId.set(m.personId, m);
  else unlinkedMembers.push(m);
});

// 2. Tạo danh sách thống nhất "Danh bạ dòng họ"
const familyDirectory = [
  ...treeData.nodes.map((p) => {
    const linkedMember = memberByPersonId.get(p.id);
    return {
      type: 'PERSON',
      id: p.id,
      person: p,
      member: linkedMember || null,
      isLinked: !!linkedMember,
      isDeceased: !!p.deathDate,
    };
  }),
  ...unlinkedMembers.map((m) => ({
    type: 'UNLINKED_MEMBER',
    id: m.id,
    person: null,
    member: m,
    isLinked: false,
    isDeceased: false,
  })),
];
```

### 7.3. Phân loại & Bộ lọc
- **Huy hiệu hiển thị**:
  - `Đã liên kết`: Gắn thẻ vai trò (`Chủ cây`, `Quản trị`, `Thành viên`) kèm thông tin tài khoản user.
  - `Chưa có tài khoản`: Gắn thẻ xám nhẹ, có nút "Gán cho thành viên" nếu là Owner.
  - `Đã mất`: Gắn biểu tượng `† Đã qua đời`.
- **Tabs lọc**:
  - `Tất cả` (Tổng số nhân vật + tài khoản).
  - `Tài khoản web` (Chỉ những người đã tạo tài khoản và tham gia web).
  - `Chưa có tài khoản` (Các cụ tổ hoặc người thân chưa tạo tài khoản web).
  - `Đã qua đời` (Danh sách tiền nhân đã khuất).
- **Bộ lọc Gia đình**: Lọc theo nhánh gia đình của từng cặp vợ chồng (`Gia đình của...`).

---

## 8. Lunar Memorial Model (Lịch Giỗ Âm Lịch Miền Nam)

### 8.1. Quy tắc văn hóa & Thuật toán thiên văn
1. **Ngày mất Âm lịch**:
   - Từ `deathDate` (Dương lịch), chuyển sang Julian Day $JD$.
   - Tính ngày âm lịch: $\text{lunarDate} = \text{convertSolarToLunar}(\text{deathDate})$.
2. **Ngày Chính Giỗ**:
   - Là ngày $\text{lunarDate.day}$ tháng $\text{lunarDate.month}$ Âm lịch.
3. **Ngày Đám Giỗ Miền Nam ("Ngày Dưới" / Tiên Thường)**:
   - Theo tập tục Nam Bộ, đám giỗ mời bà con dòng họ đến ăn uống, cúng bái vào ngày Tiên Thường (ngày hôm trước ngày chết âm lịch).
   - **Xử lý biên thiên văn chính xác tuyệt đối**:
     - Ngày dưới tương ứng với ngày mặt trời $JD - 1$.
     - Gọi `convertSolarToLunar` trên ngày $JD - 1$ sẽ tự động trả về ngày âm lịch chính xác của ngày dưới!
     - Nếu ngày mất là mùng 1 tháng Giêng $\to$ Ngày dưới tự động là ngày 29 hoặc 30 tháng Chạp năm trước!
     - Nếu tháng trước là tháng thiếu (29 ngày) $\to$ Tự động là ngày 29. Nếu tháng đủ (30 ngày) $\to$ Tự động là ngày 30.
     - Hoàn toàn không dùng phép trừ số học thông thường.
4. **Ngày Giỗ Trong Năm Hiện Tại (Dương lịch)**:
   - Sử dụng thuật toán chuyển đổi Âm $\to$ Dương: `convertLunarToSolar(lunarDay, lunarMonth, currentYear)`.
   - Tính khoảng cách ngày với hôm nay: $\Delta_{\text{days}} = \text{solarDate} - \text{today}$.
   - Trạng thái:
     - $\Delta_{\text{days}} = 0$: **Hôm nay giỗ**.
     - $\Delta_{\text{days}} = 1$: **Ngày mai giỗ** (hoặc hôm nay làm đám giỗ ngày dưới!).
     - $2 \le \Delta_{\text{days}} \le 30$: **Còn X ngày nữa**.
     - $\Delta_{\text{days}} < 0$: **Đã qua trong năm nay**.

### 8.2. UI/UX Bảng Lịch Giỗ
- **Vị trí**: Tab mới tại `FtEvents.tsx`: **"🕯️ Lịch Giỗ Âm Lịch (Ngày Dưới)"**.
- **Hiển thị cột**:
  1. **Người quá cố**: Họ tên, Giới tính, Đời thứ mấy, Quan hệ cha/mẹ.
  2. **Ngày mất Dương lịch**: DD/MM/YYYY.
  3. **Ngày Chính Giỗ**: Ngày DD tháng MM (Âm lịch).
  4. **Ngày Cúng Đám Giỗ Miền Nam (Ngày dưới)**: Ngày (DD - 1) tháng MM (Âm lịch) — Có tooltip giải thích phong tục Tiên Thường Nam Bộ.
  5. **Ngày làm đám giỗ năm nay (Dương lịch)**: Ngày DD/MM/YYYY thực tế của năm nay.
  6. **Đếm ngược / Nhắc nhở**: Badge màu nổi bật (Đỏ: Trong 3 ngày tới; Vàng: Dưới 30 ngày; Xám: Các tháng sau).
  7. **Hành động**: Nút "Tạo sự kiện gia đình" $\to$ Tự động mở form tạo `Event` loại `MEMORIAL` với ngày giờ đã điền sẵn, không duplicate.
- **Widget tại Tổng quan (`FtOverview.tsx`)**: Card nhỏ hiển thị "Đám giỗ sắp tới trong tháng" để con cháu vừa đăng nhập là thấy ngay.

---

## 9. API Contract

### 9.1. Person APIs
- `POST /family-trees/:ftId/persons`
  - Body: `CreatePersonDto` (hỗ trợ `generation?: number`, `parentIds?: string[]`, `claimForMe?: boolean`).
- `PUT /family-trees/:ftId/persons/:pid`
  - Body: `UpdatePersonDto` (hỗ trợ `generation?: number`, `parentIds?: string[]`).
- `GET /family-trees/:ftId/persons`
  - Response: Bổ sung `parentIds: string[]` và `spouseIds: string[]` cho mỗi nhân vật để phục vụ pre-fill form chỉnh sửa.

### 9.2. Tree-Data API
- `GET /family-trees/:ftId/relationships/tree-data`
  - Response: Thêm trường `bio: string | null` vào `nodes` (vẫn tuân thủ `hideLiving` masking khi đọc công khai).

### 9.3. Group Invite APIs
- `GET /family-trees/:ftId/group-invite`
  - Headers: `Authorization: Bearer <token>`
  - Response: `{ code: string, link: string, enabled: boolean, role: 'VIEWER' }`
- `POST /family-trees/:ftId/group-invite/regenerate`
  - Headers: `Authorization: Bearer <token>` (OWNER / ADMIN)
  - Response: `{ code: string, link: string, message: 'Đã đổi mã liên kết nhóm mới' }`
- `POST /family-trees/:ftId/group-invite/toggle`
  - Headers: `Authorization: Bearer <token>` (OWNER)
  - Body: `{ enabled: boolean }`
  - Response: `{ enabled: boolean, message: 'Đã cập nhật trạng thái link nhóm' }`
- `GET /invitations/group/:code`
  - Public Endpoint
  - Response: `{ valid: true, familyTree: { id, name, coverImage }, memberCount: number, defaultRole: 'VIEWER' }`
- `POST /invitations/group/:code/accept`
  - Headers: `Authorization: Bearer <token>`
  - Response: `{ success: true, alreadyMember: boolean, familyTreeId: string, message: string }`

---

## 10. Database Changes

> [!IMPORTANT]
> **NO DATABASE MIGRATION REQUIRED (Không cần migration database)**.
> - `generation` đã có sẵn trong bảng `persons`.
> - `groupInvite` được lưu an toàn dưới dạng JSON trong `FamilyTree.settings`.
> - `Relationship` và `FamilyTreeMember` đã có đầy đủ khóa ngoại và index cần thiết.

---

## 11. Frontend Architecture

1. **Shared Logic**:
   - `frontend/src/utils/lunar.ts`: Hoàn thiện thuật toán 2 chiều `convertSolarToLunar` & `convertLunarToSolar`, tính toán chuẩn xác ngày giỗ và ngày dưới miền Nam.
2. **Components Refactor**:
   - `FtPersons.tsx`:
     - Bổ sung ô nhập "Đời thứ mấy" trong modal.
     - Mở phần "🌳 Vị trí trong gia phả" cho cả form Sửa (`editing.id`).
     - Tự động điền Cha/Mẹ hiện tại, lọc bỏ chính mình và con cháu khỏi danh sách ứng viên cha mẹ.
   - `FtTree.tsx`:
     - Modal Thêm nhân vật: Bổ sung ô nhập "Đời thứ mấy".
     - Drawer chi tiết: Hiển thị đầy đủ Ngày tháng năm sinh, Ngày tháng năm mất, Âm lịch, Tiểu sử, nút sửa nhanh.
   - `FtMembers.tsx`:
     - Tích hợp view "Danh bạ dòng họ" thống nhất Person + Member.
     - Nút "🔗 Sao chép link mời nhóm".
   - `FtEvents.tsx`:
     - Bổ sung tab "Lịch Giỗ Âm Lịch (Ngày Dưới)".
   - `JoinTree.tsx`:
     - Hỗ trợ xử lý tham gia bằng tham số URL `?group=<code>` hoặc đường dẫn `/join/group/:code`.

---

## 12. Phase Breakdown (Workstreams Chi Tiết)

### Workstream F.1: Generation & Person Position Editing
- **Phạm vi**: Backend DTOs, `PersonsService.update`, `RelationshipsService.recomputeGenerations`, Modal Thêm/Sửa tại `FtPersons.tsx` & `FtTree.tsx`.
- **Files**:
  - `backend/src/modules/persons/dto/person.dto.ts`
  - `backend/src/modules/persons/persons.service.ts`
  - `backend/src/modules/relationships/relationships.service.ts`
  - `frontend/src/pages/ft/FtPersons.tsx`
  - `frontend/src/pages/ft/FtTree.tsx`

### Workstream F.2: Tree Details Drawer & Privacy Assurance
- **Phạm vi**: Trả về `bio` trong `treeData` với cơ chế masking, Drawer hiển thị đầy đủ Ngày tháng năm sinh, Ngày mất, Âm lịch, Bio, trạng thái tài khoản.
- **Files**:
  - `backend/src/modules/relationships/relationships.service.ts`
  - `frontend/src/pages/ft/FtTree.tsx`

### Workstream F.3: Unified Family Directory (`FtMembers.tsx`)
- **Phạm vi**: Merge Person và Member hiển thị thống nhất, không trùng lặp; bộ lọc tài khoản web / chưa có tài khoản / đã mất.
- **Files**:
  - `frontend/src/pages/ft/FtMembers.tsx`

### Workstream F.4: Group Join Link System
- **Phạm vi**: Backend endpoints group-invite, regenerate, toggle, public preview, accept; frontend nút copy link nhóm tại `FtMembers.tsx`, `FtInvitations.tsx`, trang preview `JoinTree.tsx`.
- **Files**:
  - `backend/src/modules/invitations/invitations.controller.ts`
  - `backend/src/modules/invitations/invitations.service.ts`
  - `frontend/src/pages/JoinTree.tsx`
  - `frontend/src/pages/ft/FtInvitations.tsx`
  - `frontend/src/pages/ft/FtMembers.tsx`

### Workstream F.5: Lunar Memorial Calendar & Southern "Ngày Dưới"
- **Phạm vi**: Thư viện `lunar.ts` (thuật toán 2 chiều, Julian Day offset cho ngày dưới), Tab Lịch Giỗ tại `FtEvents.tsx`, Widget tại `FtOverview.tsx`.
- **Files**:
  - `frontend/src/utils/lunar.ts`
  - `frontend/src/pages/ft/FtEvents.tsx`
  - `frontend/src/pages/ft/FtOverview.tsx`

### Workstream F.6: Test Suite & Verification
- **Phạm vi**: Xây dựng test suite tự động `backend/test/phase-f-audit.ts` với đầy đủ 44 kịch bản kiểm thử, chạy regression toàn bộ Phase A → E, build frontend/backend.
- **Files**:
  - `backend/test/phase-f-audit.ts`
  - `logs/CHANGELOG.md`

---

## 13. Acceptance Criteria

1. **Generation Selection**:
   - Khi tạo nhân vật không chọn cha mẹ: có thể nhập Đời 10, lưu vào DB đúng `generation = 10`.
   - Khi chọn cha mẹ (Đời 10): tự động gợi ý Đời 11; lưu vào DB đúng `generation = 11`.
   - Con của người Đời 11 tự động nhận Đời 12.
2. **Position Editing**:
   - Mở modal sửa nhân vật: Đổi Cha mẹ thành công $\to$ Cây gia phả cập nhật ngay vị trí.
   - Thử gán con làm cha của cha mẹ $\to$ Bị chặn ngay lập tức bởi Cycle Detection với lỗi 400 rõ ràng.
   - Sửa thế hệ cụ tổ từ 10 thành 15 $\to$ Toàn bộ con cháu tự động dời từ 11 thành 16, 12 thành 17.
3. **Tree Drawer Detail**:
   - Nhấn vào node: Hiển thị đầy đủ nhãn "Ngày tháng năm sinh: DD/MM/YYYY", "Ngày tháng năm mất: DD/MM/YYYY", ngày âm lịch, tiểu sử.
4. **Unified Members Directory**:
   - Thêm nhân vật mới trên cây $\to$ Mở trang Thành viên thấy ngay nhân vật đó xuất hiện trong danh bạ với huy hiệu "Chưa liên kết tài khoản".
5. **Group Join Link**:
   - Copy link nhóm $\to$ Gửi cho tài khoản khác mở ra thấy tên dòng họ, nhấn tham gia thành công với vai trò VIEWER.
   - Khi Owner bấm "Đổi mã mới": link cũ lập tức báo lỗi 404/410 không cho tham gia nữa.
   - Khi Owner bấm "Khóa link nhóm": link báo lỗi 403 không cho tham gia nữa.
6. **Lunar Memorial Calendar**:
   - Người mất ngày 20/09/2020 Dương lịch $\to$ Tính ra ngày Chính giỗ 04/08 Âm lịch, ngày Đám giỗ miền Nam 03/08 Âm lịch (ngày dưới).
   - Ca biên: Người mất ngày 01/01 Âm lịch $\to$ Ngày dưới tính chính xác là ngày 29 hoặc 30 tháng Chạp năm trước.

---

## 14. Automated Test Plan (`backend/test/phase-f-audit.ts`)

Xây dựng test suite 44 kịch bản kiểm thử không dùng `toBeTruthy()` chung chung:

1. `test_create_person_custom_root_generation_10`
2. `test_create_child_inherits_generation_11`
3. `test_create_grandchild_inherits_generation_12`
4. `test_reject_child_generation_less_than_parent`
5. `test_update_root_generation_propagates_to_descendants`
6. `test_update_person_change_parents_recomputes_generations`
7. `test_update_person_cycle_detection_blocks_descendant_as_parent`
8. `test_update_person_remove_parents_becomes_root`
9. `test_update_person_cross_tree_parent_rejected`
10. `test_tree_data_includes_bio_for_authorized_users`
11. `test_tree_data_masks_bio_and_birthdate_for_living_in_public_mode`
12. `test_group_invite_get_or_create_token`
13. `test_group_invite_token_has_high_entropy`
14. `test_group_invite_preview_public_returns_minimal_info`
15. `test_group_invite_preview_no_leak_of_emails_or_persons`
16. `test_group_invite_join_success_as_viewer`
17. `test_group_invite_join_already_member_idempotent`
18. `test_group_invite_regenerate_invalidates_old_token`
19. `test_group_invite_disabled_blocks_preview_and_join`
20. `test_group_invite_non_owner_cannot_regenerate`
21. `test_group_invite_non_owner_cannot_toggle`
22. `test_lunar_conversion_known_dataset_tet_2026`
23. `test_lunar_conversion_known_dataset_tet_2025`
24. `test_lunar_ngay_duoi_normal_day_decrements_by_1`
25. `test_lunar_ngay_duoi_day_1_wraps_to_previous_month_end`
26. `test_lunar_ngay_duoi_tet_day_1_wraps_to_thang_chap`
27. `test_lunar_annual_anniversary_current_year_solar_date`
28. `test_lunar_countdown_days_calculation`
29. `test_memorial_event_creation_from_death_anniversary`
30. `test_prevent_duplicate_memorial_event_creation`
... (Tổng cộng 44 bài test nghiêm ngặt).

---

## 15. Regression Plan

Sau khi implement, chạy toàn bộ các test suite đã hoàn thành:
1. `backend/test/security-audit.ts` (10/10 PASS)
2. `backend/test/phase-b-audit.ts` (14/14 PASS)
3. `backend/test/content-milestones-audit.ts` (12/12 PASS)
4. `backend/test/member-profile-audit.ts` (15/15 PASS)
5. `backend/test/person-position-claim-audit.ts` (41/41 PASS)
6. `backend/test/phase-f-audit.ts` (44/44 PASS)

---

## 16. Browser Verification

Sử dụng browser subagent kiểm tra trên các độ phân giải:
- Desktop: `1280x800`
- Tablet: `768x1024`
- Mobile: `390x844`

**Nội dung kiểm tra**:
1. Form Thêm nhân vật: Chọn đời, chọn cha mẹ, tạo nhân vật.
2. Form Sửa nhân vật: Thay đổi cha mẹ, sửa đời.
3. Cây gia phả: Bấm node, kiểm tra drawer hiển thị ngày sinh, ngày mất, âm lịch, bio.
4. Danh bạ thành viên: Kiểm tra hiển thị nhân vật mới, test nút Copy Link Nhóm.
5. Link nhóm: Dán link mời nhóm vào tab ẩn danh, kiểm tra preview và join.
6. Lịch giỗ: Kiểm tra tab lịch giỗ âm lịch, hiển thị ngày chính giỗ, ngày dưới miền Nam, đếm ngược.
*(Nếu browser môi trường lỗi hoặc out of control, ghi nhận trung thực NOT VERIFIED theo rule).*

---

## 17. Security Review

- **Tenant Isolation**: Mọi thao tác đổi cha mẹ, tạo nhân vật, gán quan hệ đều được kiểm tra `familyTreeId` chặt chẽ, chặn 100% cross-tenant injection.
- **RBAC**: Chỉ `OWNER` và `ADMIN` được đổi link nhóm hoặc chỉnh sửa nhân vật người khác tạo.
- **Data Privacy**: Endpoint công khai group-invite preview và public tree-data không bao giờ làm lộ thông tin cá nhân của người còn sống hoặc email của thành viên.
- **Cycle Prevention**: Thuật toán BFS DAG traversal ngăn chặn tuyệt đối lỗi đồ thị vô tận.

---

## 18. Performance Considerations

- Không có N+1 query: `treeData` và `listMembers` đều là batch query 1 lần.
- Merge frontend chạy trên bộ nhớ RAM trình duyệt ($< 1000$ node mất $< 2\text{ms}$).
- Thuật toán `recomputeGenerations` hội tụ trong $O(V + E)$ vòng lặp.

---

## 19. Documentation

- Cập nhật [logs/CHANGELOG.md](file:///d:/Du_An/GiaPha/giapha/logs/CHANGELOG.md) chi tiết các endpoints và tính năng mới.
- Cập nhật [README.md](file:///d:/Du_An/GiaPha/giapha/README.md) nếu có thay đổi về tính năng chung.

---

## 20. Git Strategy

- Không `git reset --hard`, không `git clean -fd`.
- Giữ nguyên các file dirty hiện tại của workspace.
- Ghi nhận đầy đủ Phase F ownership.

---

## 21. Risks / Technical Debt

- **Notification Infrastructure**: Dự án hiện chưa có email service thật hay push notification daemon. Việc "thông báo cho dòng họ" trong Phase F được triển khai bằng cách tạo `Event` gia đình hiển thị trên Dashboard/Calendar; hệ thống notification tự động (Email/Push/SMS) sẽ được xếp vào tương lai.
- **Spouse Generations**: Trong văn hóa Việt Nam, vợ chồng thường cùng thế hệ nhưng có thể chênh lệch tuổi tác. Hệ thống không ép thế hệ của vợ/chồng phải giống nhau nếu họ có phả hệ riêng.

---

## 22. Definition of Done

Phase F chỉ được coi là hoàn tất khi:
- [ ] Generation model & propagation hoạt động chuẩn xác theo thiết kế Root-Offset DAG.
- [ ] Parent position editing hỗ trợ thay đổi an toàn, có cycle detection.
- [ ] Multiple spouses được bảo vệ an toàn, không bị mất khi sửa nhân vật.
- [ ] Tree details drawer hiển thị đầy đủ ngày tháng năm sinh, ngày mất, âm lịch, bio.
- [ ] Danh bạ thành viên hiển thị đầy đủ nhân vật trên cây kèm trạng thái liên kết.
- [ ] Group Join Link hoạt động an toàn với token 128-bit, hỗ trợ regenerate và toggle.
- [ ] Thuật toán Âm lịch & Ngày dưới Miền Nam vượt qua các test case biên chính xác tuyệt đối.
- [ ] Toàn bộ 44 test case Phase F PASS 100%.
- [ ] Toàn bộ regression test suite Phase A → E PASS 100%.
- [ ] Frontend build (`tsc && vite build`) exit code 0.
- [ ] Backend build (`tsc`) exit code 0.
- [ ] CHANGELOG.md được cập nhật đầy đủ.
