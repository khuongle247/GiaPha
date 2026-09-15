# 📋 Nhật Ký Thay Đổi (Change Log)

> **Quy tắc**: Mọi thay đổi trong dự án PHẢI được ghi lại vào file này.
> Mỗi lần thực hiện tác vụ, kiểm tra nếu chưa có mục cho lần thay đổi này thì THÊM MỚI.

## [2026-09-15 20:30] - PHASE 6: FAMILY DIRECTORY HUB & HOMEPAGE REFINEMENTS
### Thông tin
- **Người thực hiện**: AI (Principal Software Architect & Full-Stack Engineer)
- **Mục tiêu**:
  1. Nâng cấp toàn diện `/f/:ftId/members` thành **Family Directory Hub** (Trung tâm Danh bạ & Quản trị Dòng họ).
  2. Khắc phục lỗi phát hiện tiền nhân đã khuất (kiểm tra trường `deathDate` và từ khóa tiểu sử thay vì `isDead` không tồn tại trong CSDL).
  3. Lược bỏ phần *"Đối chiếu giá trị"* (Sổ Giấy vs Gia Phả Số) khỏi Trang chủ theo phản hồi người dùng.
  4. Tạm ẩn trang *"Khám phá"* (`/discover`, `/explore`) trên thanh điều hướng chính và các nút kêu gọi hành động (CTA).
- **Phạm vi hoàn thành**:
  1. **Trung Tâm Danh Bạ Dòng Họ (`frontend/src/pages/ft/FtMembers.tsx`)**:
     - Thống kê nhân khẩu: Tổng nhân khẩu (`Person`), Phổ thế hệ (`Đời 1 → Đời N`), Tài khoản web đã liên kết (`User`), Tiền nhân đã khuất.
     - Bộ chuyển đổi chế độ xem Grid View (Thẻ di sản) & List View (Bảng danh sách), tự động lưu tùy chọn vào `localStorage`.
     - Hệ thống đa bộ lọc: Theo thế hệ, giới tính, cụm gia đình, và trạng thái (Tất cả, Có tài khoản web, Chưa có tài khoản, Đã mất).
     - Phân quyền & Quản trị: Đổi vai trò thành viên (chống tự đổi vai trò, bảo vệ `OWNER`), chủ động gán / hủy gán nhân vật trên cây, xóa thành viên an toàn (giữ nguyên vẹn `Person` và `User`).
     - Tiện ích gia tộc: Xem trên cây (`/f/:ftId/tree?focus=:personId`), gọi điện thoại trực tiếp, xuất danh bạ CSV chống formula injection có UTF-8 BOM, in danh bạ A4 trang nhã.
     - Hàm nhận diện tiền nhân đã khuất `isNodeDeceased` đa tầng, hiển thị chính xác số lượng tiền nhân đã mất kèm chu kỳ đám giỗ 2 ngày Âm lịch (Tiên Thường & Chính Kỵ).
  2. **Tinh Chỉnh Trang Chủ & Điều Hướng**:
     - Bỏ component `ComparisonSection` khỏi `frontend/src/pages/Home.tsx`.
     - Tạm ẩn mục Khám Phá trên Navbar (`Layout.tsx`), Footer (`HomeFooter.tsx`), Hero CTAs (`HeroSection.tsx`), Story CTA (`StoryFinalCta.tsx`), và tự động redirect `/discover` & `/explore` về `/` (`App.tsx`).
- **Kiểm thử & Đảm bảo chất lượng**:
  - `phase6-family-directory.spec.ts`: Đạt 68/68 assertions (100%).
  - Toàn bộ các bộ test hồi quy từ Phase 1 đến Phase 5 chạy PASS 100%.
  - `npx tsc --noEmit` hoàn thành với 0 lỗi trên cả Frontend và Backend.
  - Zero Data Loss: Số lượng bản ghi CSDL được kiểm soát và bảo toàn tuyệt đối.

## [2026-09-10 13:30] - STORYTELLING & BRAND IDENTITY: Hoàn Thành Trang Storytelling Độc Lập "Về Một Nếp Nhà" (`/story`)
### Thông tin
- **Người thực hiện**: AI (Principal Software Architect & Full-Stack Engineer)
- **Mục tiêu**: Xây dựng trang storytelling độc lập, sâu lắng giải đáp câu hỏi *"Vì sao Gia Phả được tạo ra?"*, xuất phát từ tâm sự của người con Tiền Giang (miền Tây Nam Bộ) mong muốn gìn giữ cội nguồn gia tộc khi người trẻ ngày càng bận rộn.
- **Phạm vi hoàn thành**:
  1. **10 Components Chuyên Biệt (`frontend/src/components/story/`)**:
     - `StoryHero.tsx`: Headline thơ mộng *"Một ngày nào đó, liệu chúng ta có còn nhớ?"*, câu đối triết lý, tranh `heritage-woman-lotus.webp`, nút `[ Đọc chia sẻ của tôi ]`.
     - `WhyWeForgetSection.tsx`: Góc nhìn thực tế, chân thành: Rời quê lập nghiệp, khoảng cách thế hệ, quy luật thời gian.
     - `SmallMemoriesSection.tsx`: 6 thẻ ký ức mộc mạc: Nén nhang trầm, mâm cơm ngày giỗ, di ảnh cũ, lời dặn dò, đêm 30 Tết canh nồi bánh tét, chiếc xuồng sông nước miền Tây.
     - `OriginStorySection.tsx`: Cầu nối dẫn dắt từ trăn trở đứa cháu nhỏ không nhớ tên cụ cố đến nút mở modal tâm sự.
     - `MyStoryModal.tsx`: Modal tâm sự cá nhân của người con Tiền Giang, hiệu ứng kính mờ, phím Escape, cuộn đọc mượt mà, cảm xúc sâu lắng về giỗ 2 ngày Tiên Thường và Chánh Giỗ.
     - `TraditionsSection.tsx`: Triết lý *"Mỗi gia đình một nếp nhà"* — tôn trọng sự đa dạng, không phán xét, không áp đặt lề thói.
     - `FromIdeaToRealitySection.tsx`: Hành trình từ phác thảo gia đình đến nền tảng số hoàn thiện, kèm tác phẩm `heritage-family.webp`.
     - `GenealogyMeaningSection.tsx`: Biểu tượng 3 tầng phả hệ: Gốc Rễ — Thân Cành — Lá Hoa (*"Cây cho biết ta từ đâu đến, câu chuyện cho biết ta là ai"*).
     - `TetConnectionSection.tsx`: Ý nghĩa ngày Tết đoàn viên, kèm tác phẩm `heritage-woman-aodai.webp`.
     - `StoryFinalCta.tsx`: Chiếu thư kết thúc trang trọng, điều hướng linh hoạt tới `/tree`, `/register` và `/explore`.
  2. **Tạo Trang Chính & Tích Hợp Hệ Thống**:
     - Tạo `frontend/src/pages/Story.tsx` kết nối tuần tự 10 component và quản lý state mở `MyStoryModal`.
     - `App.tsx`: Nạp `Story` qua `lazy()`, đăng ký route `/story` và alias redirect `/ve-mot-nep-nha`.
     - `Layout.tsx`: Thêm mục `Về Một Nếp Nhà` (icon `BookOpen`) vào Header Nav, Mobile Drawer và Footer Quick Links.
     - `CulturalStorySection.tsx`: Bổ sung banner liên kết sang `/story` từ trang chủ.
- **Kiểm thử**:
  - `npm run build` hoàn thành 100% trong 9.41s, 0 lỗi TypeScript, chunk tách riêng 41.27 kB.
  - `curl -i http://localhost:3000/story` trả về HTTP 200 OK.
  - Toàn bộ 21/21 tests backend audit chạy PASS 100%.

## [2026-09-10 12:35] - UI/UX & AI HERITAGE VISUAL: Hoàn Thành Redesign Homepage + AI Heritage Woman Visual (Áo Dài & Nón Lá) + Motion Design Chuyên Nghiệp
### Thông tin
- **Người thực hiện**: AI (Principal Software Architect & Full-Stack Engineer)
- **Định hướng**: *Heritage Modernism — 70% Modern SaaS + 30% Vietnamese Heritage*.
- **Phạm vi hoàn thành**:
  1. **Tạo & Tuyển chọn Tác phẩm AI Heritage Woman**:
     - Tạo 2 candidates tranh nghệ thuật số độc quyền người phụ nữ Việt Nam trong tà áo dài lụa trắng ngà và nón lá bài thơ duyên dáng.
     - Tuyển chọn tác phẩm hoàn mỹ nhất: thần thái đoan trang, nụ cười hiền hậu, trang phục thuần Việt, không lai tạp yếu tố cổ trang Trung Quốc hay váy cưới.
     - Lưu trữ tối ưu tại `frontend/public/images/heritage/heritage-woman-aodai.webp` (642 KB).
  2. **Component Độc Lập `HeritageWomanVisual.tsx`**:
     - Khung vòm di sản **Heritage Arch** (`border-radius: 180px 180px 32px 32px`), viền vàng kim ấm, quầng sáng mềm và gradient mask đáy ảnh.
     - Mạng phả hệ SVG mỏng nhẹ ẩn nền làm ẩn dụ gắn kết dòng tộc.
     - Huy hiệu danh dự `Nếp Nhà Gia Phong · Gìn Giữ Cội Nguồn`.
  3. **Split Hero Layout 2 Cột (`HeroSection.tsx`)**:
     - Cột trái (58%): Headline *"Lưu giữ câu chuyện gia đình qua nhiều thế hệ"*, câu đối *"Cây có cội mới trổ cành xanh lá — Nước có nguồn mới chảy xiết thành sông"*, subtitle tôn vinh phong tục giỗ chạp Tiên Thường, Smart CTAs (hướng đến các route thật `/discover`, `/register`, `/join`, `/dashboard`), và Trust badges.
     - Cột phải (42%): Nhúng `HeritageWomanVisual` với entrance và ambient float mượt mà.
  4. **Đồng Bộ Visual Trang Xác Thực (`AuthVisualCanvas.tsx`)**:
     - Thêm layer bóng mờ nghệ thuật người phụ nữ áo dài nón lá (8% - 11% opacity) hòa quyện cùng mạng lưới phả hệ SVG trên trang Login/Register.
  5. **CSS Utilities & Accessibility (`index.css`)**:
     - Bổ sung `.heritage-arch`, `.mask-hero-fade`, `.ambient-float` (22s).
     - Tuân thủ chuẩn tiếp cận WCAG 2.1 AA (`@media (prefers-reduced-motion: reduce)`).
- **Kiểm thử**:
  - `npm run build` hoàn thành 100% trong 8.32s, 0 lỗi TypeScript.
  - Toàn bộ 21/21 tests backend audit chạy PASS 100%.

## [2026-09-10 11:10] - CULTURAL CUSTOM & DOMAIN LOGIC: Cập nhật Chu Kỳ Đám Giỗ Truyền Thống 2 Ngày Âm Lịch (Tiên Thường & Chính Kỵ)
### Thông tin
- **Người thực hiện**: AI (Principal Software Architect & Full-Stack Engineer)
- **Bối cảnh & Nghiên cứu phong tục**:
  - Người dùng tra cứu và chuẩn hóa: Phong tục cúng giỗ của người Việt (đặc biệt rất phổ biến và sâu đậm ở Nam Bộ cũng như văn hóa truyền thống toàn quốc) là **kỳ đám giỗ diễn ra trong 2 ngày liên tiếp tính theo Âm lịch**:
    1. **Ngày 1 — Lễ Tiên Thường (Ngày Dưới / Ngày Nhóm Họ / Cúng Chiều)**: Diễn ra vào **ngày liền trước ngày mất theo Âm lịch**. Con cháu dòng họ tề tựu đông đủ từ trưa hoặc chiều để cùng nhau nấu nướng mâm cỗ Tiên Thường, dâng cúng thỉnh mời tiên tổ và người đã khuất về sum họp gia đình ("Tiên Thường" nghĩa là nếm trước đồ cúng).
    2. **Ngày 2 — Lễ Chính Kỵ (Ngày Trên / Đúng Ngày Mất)**: Diễn ra vào **đúng ngày mất theo Âm lịch**. Sáng ngày này làm đại lễ cúng giỗ chính trang nghiêm, thắp hương tưởng niệm ngày mất và con cháu thụ lộc, gắn kết gia phong.
- **Phạm vi hoàn thành**:
  1. **Thuật toán thiên văn & Logic đếm ngược (`frontend/src/utils/lunar.ts`)**:
     - Cập nhật interface `MemorialInfo`: tách bạch và tính toán chi tiết cả 2 ngày:
       - `day1Title`, `day1LunarText`, `day1SolarFormatted`, `day1SolarDate`, `day1Day`, `day1Month`
       - `day2Title`, `day2LunarText`, `day2SolarFormatted`, `day2SolarDate`, `day2Day`, `day2Month`
       - `activeMemorialDay`: cờ nhận diện ngày 1 hay ngày 2 đang diễn ra nếu là hôm nay.
     - Sửa logic đếm ngược & trạng thái:
       - Khi bước sang Ngày 2 (ngày chính kỵ), hệ thống trước đây từng bị đánh dấu nhầm là đã qua (`PASSED`). Nay nhận diện chuẩn xác:
         - `today === day1`: `status = 'TODAY'`, `activeMemorialDay = 1` ("Hôm nay: Ngày 1 — Cúng Tiên Thường (Ngày dưới)")
         - `today === day2`: `status = 'TODAY'`, `activeMemorialDay = 2` ("Hôm nay: Ngày 2 — Cúng Chính Kỵ (Đúng ngày mất)")
         - `today < day1` với `daysToDay1 === 1`: `status = 'TOMORROW'` ("Ngày mai: Bắt đầu đám giỗ (Lễ Tiên Thường)")
         - `today > day2`: `status = 'PASSED'` ("Đã qua trong năm nay")
  2. **Giao diện Sự kiện & Lịch giỗ (`frontend/src/pages/ft/FtEvents.tsx`)**:
     - Cập nhật tab title: `🕯️ Lịch Giỗ Âm Lịch (2 Ngày Truyền Thống)`.
     - Bổ sung banner văn hóa giải thích cặn kẽ ý nghĩa của 2 ngày Âm lịch: Ngày 1 (Tiên Thường / Ngày dưới) và Ngày 2 (Chính Kỵ / Ngày trên).
     - Thẻ cúng giỗ hiển thị song song 2 khối thời gian rõ nét cho Ngày 1 và Ngày 2 (cả Âm lịch và Dương lịch tương ứng từng năm).
     - Nút "Tạo sự kiện gia đình" tự động điền sự kiện bao quát trọn vẹn 2 ngày của kỳ giỗ.
  3. **Giao diện Tổng quan (`frontend/src/pages/ft/FtOverview.tsx`)**:
     - Nâng cấp widget "🕯️ Đám giỗ sắp tới (Chu kỳ 2 ngày Âm lịch)".
     - Thẻ tóm tắt hiển thị rõ thông tin cả N1 (Tiên Thường) và N2 (Chính Kỵ) cùng badge trạng thái chính xác ngày đang diễn ra.
  4. **Cây Gia Phả (`frontend/src/pages/ft/FtTree.tsx`)**:
     - Nâng cấp modal chi tiết khi nhấp vào nhân vật đã khuất trên cây phả hệ: hiển thị chi tiết chu kỳ đám giỗ 2 ngày Âm lịch (Ngày 1: Tiên Thường, Ngày 2: Chính Kỵ) kèm ngày quy đổi Dương lịch của năm hiện tại.
  5. **Danh bạ thành viên (`frontend/src/pages/ft/FtMembers.tsx`)**:
     - Nâng cấp modal xem thông tin thành viên đã tạ thế, thể hiện trang trọng lịch giỗ 2 ngày Âm lịch.
  6. **Interactive Tree Demo (`frontend/src/components/home/InteractiveTreeDemo.tsx`)**:
     - Cập nhật panel demo cây phả hệ mẫu trên trang chủ giới thiệu phong tục cúng giỗ truyền thống 2 ngày Âm lịch.
- **Kiểm thử & Xác nhận**:
  - `npm run build` ở Frontend hoàn thành sạch 100% trong 25.10s, không còn lỗi TypeScript.
  - Toàn bộ 21/21 tests tích hợp backend (`test/phase-f-audit.ts`) chạy PASS 100%.

## [2026-09-09 22:20] - UI/UX & MOTION DESIGN: Hoàn thành Phase G — Tái thiết kế Trang Chủ & Hệ thống Visual Background Xác Thực (Heritage Modernism & Motion Design Chuyên Nghiệp)
### Thông tin
- **Người thực hiện**: AI (Principal Software Architect & Full-Stack Engineer)
- **Phạm vi hoàn thành**:
  1. **Hệ thống Design & Motion Tokens (`frontend/src/index.css`, `tailwind.config.js`)**:
     - Bổ sung bảng màu Heritage Tokens: `--heritage-gold`, `--heritage-red`, `--heritage-green`, `--heritage-paper`, `--heritage-card`, `--heritage-border`.
     - Bổ sung hệ thống Motion Tokens: `--motion-fast` (150ms), `--motion-normal` (300ms), `--motion-slow` (600ms), `--motion-ambient` (25s), `--ease-standard`, `--ease-emphasized`.
     - Tiện ích di sản: `.glass-heritage`, `.golden-glow`, `.paper-texture`, `.heritage-card`.
     - Cơ chế hỗ trợ tiếp cận (Accessibility) chuẩn WCAG 2.1 AA: `@media (prefers-reduced-motion: reduce)` tự động tắt animation decorative, bỏ backdrop-filter nặng, chuyển sang nền solid nhẹ nhàng.
  2. **Trang Chủ Di Sản Mới (`frontend/src/pages/Home.tsx`)**:
     - Hợp nhất 7 phân đoạn văn hóa & tính năng:
       - `HeroSection.tsx`: Slogan hào sảng *"Cây có cội mới trổ cành xanh lá — Nước có nguồn mới chảy xiết thành sông"*, badge bảo chứng, nút CTA chuyển đổi thông minh theo trạng thái đăng nhập.
       - `InteractiveTreeDemo.tsx`: Mô phỏng cây phả hệ 4 đời bằng SVG + HTML thuần, hiệu ứng line-drawing, hỗ trợ click xem chi tiết nhân vật (lịch giỗ âm lịch, ngày cúng Tiên Thường Nam Bộ, huy hiệu "Đây là tôi").
       - `FourPillarsSection.tsx`: 4 trụ cột (Lịch giỗ ngày dưới, Đa thế hệ, Link Zalo 1-click, Bảo mật gia phong).
       - `ComparisonSection.tsx`: Bảng đối chiếu Sổ gia phả giấy vs. Nền tảng số vĩnh cửu.
       - `CulturalStorySection.tsx`: Ký ức tiền nhân & Cột mốc lịch sử gia tộc.
       - `ProverbBanner.tsx`: Hoành phi câu đối hoàng kim *"Tổ tông công đức thiên niên thịnh — Tử hiếu tôn hiền vạn đại vinh"*.
       - `HeritageCta.tsx`: Chiếu thư hoàng kim kêu gọi gìn giữ di sản gia đình.
  3. **Hệ thống Visual Background Xác Thực (`AuthVisualCanvas.tsx`, `AuthSplitLayout.tsx`)**:
     - Đóng gói component vector SVG/CSS tái sử dụng `AuthVisualCanvas.tsx`:
       - Layer 1: Base tint (radial gradient ấm dịu).
       - Layer 2: Genealogy network SVG với độ mờ tinh tế 3% – 12%, không tranh chấp thị giác với form.
       - Layer 3: Heritage motif vân mây Đại Việt tối giản (opacity 2% – 4%).
       - Layer 4: Ambient particles lơ lửng rất chậm.
     - `AuthSplitLayout.tsx`: Bố cục 2 cột (50/50) trên Desktop, 1 cột ưu tiên form trên Mobile.
     - Cập nhật `Login.tsx` & `Register.tsx`: Gọn gàng, sạch sẽ, không nhúng inline SVG, giữ nguyên 100% logic auth và validation.
  4. **Điều hướng, SEO & Bản sắc (`Layout.tsx`, `index.html`)**:
     - Cập nhật biểu tượng TreePine mạ vàng và slogan *"Gia Phả Dòng Họ — Vẹn nguyên cội nguồn, trường tồn ngàn năm"*.
     - Footer mang phong vị gia đình Việt Nam ấm áp.
     - Meta SEO đầy đủ (Title, Description, Keywords, OG tags).
  5. **Kiểm thử & Đảm bảo toàn vẹn**:
     - `npm run build` chạy sạch trong 10s, 0 lỗi TypeScript.
     - Toàn bộ 6/6 test suites backend PASS 100% (Phase F: 21/21, Positioning/Claim: 41/41, Profile: 8/8, Milestones: 9/9, Phase B: 5/5, Security: 7/7).

## [2026-09-09 21:10] - FEATURE & COMPLIANCE: Hoàn thành Phase F — Quản trị thế hệ, Chỉnh sửa vị trí gia phả, Group Join Link & Lịch Giỗ Âm Lịch (Miền Nam)
### Thông tin
- **Người thực hiện**: AI (Principal Software Architect & Full-Stack Engineer)
- **Phạm vi hoàn thành**:
  1. **Workstream F.1: Quản trị thế hệ (Generation Selection) khi tạo nhân vật**:
     - Bổ sung `generation` vào `CreatePersonDto` và `UpdatePersonDto`.
     - Cho phép tùy chỉnh Đời (Generation) khi tạo nhân vật gốc hoặc con cháu, kèm validation chặt chẽ: `generation(con) > max(parents)`. Bị từ chối HTTP 400 nếu thế hệ con $\le$ cha mẹ.
     - Tự động gợi ý đời tiếp theo nhưng không ép buộc cố định đối với cụ tổ chi phái.
  2. **Workstream F.2: Chỉnh sửa vị trí gia phả, đổi cha mẹ & chống vòng lặp**:
     - Bổ sung `parentIds?: string[]` (Authoritative Desired Parent Set) trong `UpdatePersonDto` và `PersonsService.update()`.
     - Tự động phát hiện và ngăn chặn vòng lặp phả hệ (Cycle Detection) thông qua `RelationshipsService.wouldCreateCycle()`, trả về HTTP 400 khi gán con cháu làm cha mẹ tổ tiên.
     - Mô hình Root-Offset DAG: khi đổi đời của cụ tổ hoặc đổi cha mẹ, hệ thống tự động tái tính toán thế hệ (`recomputeGenerations`) và lan truyền topological an toàn đến toàn bộ con cháu.
     - Bảo vệ nguyên vẹn quan hệ hôn phối đa phu thê (không xóa nhầm vợ/chồng khi cập nhật cha mẹ).
     - Frontend `FtPersons.tsx` hỗ trợ chọn lại Cha/Mẹ trong modal sửa thông tin, tự động loại trừ chính mình và con cháu khỏi danh sách ứng viên cha mẹ.
  3. **Workstream F.3: Danh bạ thành viên & nhân vật đồng bộ (`FtMembers.tsx`)**:
     - Hợp nhất toàn bộ `Person` nodes trên cây và tài khoản `FamilyTreeMember` thành danh bạ thống nhất.
     - Hiển thị đầy đủ mọi người thân trong dòng họ (ngay cả khi chưa có tài khoản web).
     - Phân loại rõ ràng qua 4 bộ lọc trạng thái: `Tất cả`, `Có tài khoản web`, `Chưa có tài khoản`, `† Đã mất`.
     - Nút "🔗 Sao chép link mời nhóm" trực tiếp tại Header để chia sẻ nhanh qua Zalo / Messenger.
  4. **Workstream F.4: Tham gia dòng họ bằng Link nhóm (Group Join Link)**:
     - Sinh mã mời nhóm 128-bit entropy (`crypto.randomBytes(16).toString('hex')`) lưu trữ an toàn trong `FamilyTree.settings.groupInvite`.
     - Endpoint `GET /family-trees/:id/group-invite`, `POST /family-trees/:id/group-invite/regenerate`, `PATCH/POST /family-trees/:id/group-invite/toggle`.
     - Public preview `GET /invitations/group/:code` bảo mật, không làm rò rỉ dữ liệu gia phả riêng tư.
     - Con cháu bấm vào link nhóm (`POST /invitations/group/:code/accept`) tham gia ngay với vai trò `VIEWER`, cơ chế Idempotent không bao giờ lỗi khi click lại nhiều lần.
     - Giao diện `JoinTree.tsx` nhận diện tự động `?group=...` và hiển thị thẻ gia nhập dòng họ trang trọng.
     - Giao diện `FtInvitations.tsx` có bảng điều khiển Link nhóm: Sao chép link, Bật/Tắt và Đổi mã mới.
  5. **Workstream F.5: Lịch Giỗ Âm Lịch & Phong tục cúng giỗ Miền Nam ("Ngày dưới - Tiên Thường")**:
     - Thuật toán thiên văn `frontend/src/utils/lunar.ts` tính toán ngày Chính giỗ (Âm lịch) và ngày Cúng giỗ Miền Nam ("Ngày dưới" = Julian Day - 1), xử lý chuẩn xác ngày mùng 1 đầu tháng lùi về ngày cuối tháng trước.
     - Tab "🕯️ Lịch Giỗ Âm Lịch (Ngày Dưới)" tại `FtEvents.tsx`: bảng lịch giỗ con cháu, đếm ngược ngày giỗ sắp tới trong năm, nút "+ Tạo sự kiện gia đình" tự động điền thông tin ngày dưới và ngày chính giỗ.
     - Widget "🕯️ Đám giỗ sắp tới" hiển thị trang trọng trên trang tổng quan `FtOverview.tsx`.
     - Modal cây gia phả `FtTree.tsx` hiển thị đầy đủ thông tin ngày tháng năm sinh, ngày mất, âm lịch, ngày dưới, bio và liên kết tài khoản.
  6. **Workstream F.6: Kiểm thử & Đảm bảo toàn vẹn hệ thống**:
     - Suite kiểm thử tích hợp `backend/test/phase-f-audit.ts`: 21/21 kịch bản PASS 100%.
     - Regression tests: `person-position-claim-audit.ts` (41/41 PASS), `member-profile-audit.ts` (8/8 PASS), `content-milestones-audit.ts` (9/9 PASS), `phase-b-audit.ts` (5/5 PASS), `security-audit.ts` (7/7 PASS).
     - Frontend compile sạch `npm run build` không lỗi TypeScript hay Vite bundle.


## [2026-09-09 20:00] - UX REFINEMENT: Nâng cấp trải nghiệm nhập Ngày tháng năm sinh & Ngày tháng năm mất (Modal Thêm/Sửa nhân vật)
### Thông tin
- **Người thực hiện**: AI (Principal Software Architect & Full-Stack Engineer)
- **Phạm vi**:
  - `frontend/src/pages/ft/FtPersons.tsx`: Modal thêm và chỉnh sửa nhân vật của Quản trị viên (Owner).
  - `frontend/src/pages/ft/FtTree.tsx`: Modal thêm nhanh nhân vật trên khung vẽ Cây gia phả (Tree Canvas).
### Chi tiết thay đổi:
  1. **Nhãn ngày sinh**: Đổi từ nhãn ngắn "Ngày sinh" thành nhãn rõ ràng, chuẩn mực "Ngày tháng năm sinh".
  2. **Bố cục hàng Giới tính & Ngày sinh**: Chuyển thành bố cục 2 cột cân đối và trực quan (`Giới tính` bên trái, `Ngày tháng năm sinh` bên phải).
  3. **Tùy chọn "Đã mất" (Deceased Checkbox)**:
     - Thêm checkbox tích chọn "Đã mất".
     - Mặc định khi thêm nhân vật mới: checkbox không được tích (người còn sống), ô nhập "Ngày tháng năm mất" ẩn hoàn toàn.
     - Khi người dùng tích chọn "Đã mất": hiển thị ô nhập "Ngày tháng năm mất" với hiệu ứng fade-in mượt mà.
     - Khi bỏ tích: tự động xóa giá trị và gửi `deathDate: null / undefined` lên backend, đảm bảo tính nhất quán dữ liệu người còn sống (không bị lộ thông tin riêng tư/masking).
     - Khi mở modal chỉnh sửa nhân vật (`FtPersons.tsx`): tự động nhận diện nếu nhân vật đã có `deathDate` thì bật sẵn checkbox "Đã mất" và hiển thị ô ngày mất.
- **Kiểm thử**: Frontend build sạch (`tsc && vite build`) không lỗi.

## [2026-09-09 19:55] - FEATURE & INTEGRITY: Triển khai Phase E — Vị trí nhân vật trên cây gia phả, Tự gán hồ sơ (Self-Claim) & Quản trị liên kết Node tài khoản
### Thông tin
- **Người thực hiện**: AI (Principal Software Architect & Full-Stack Engineer)
- **Phạm vi**:
  1. **Workstream E.1: Backend Domain & Positioning Service**:
     - Export `RelationshipsService` từ `RelationshipsModule`, inject vào `PersonsModule`.
     - Cập nhật `CreatePersonDto` bổ sung các trường vị trí: `parentIds?: string[]` (hỗ trợ đa cha mẹ, cha + mẹ), `spouseId?: string`, `spouseStatus?: 'MARRIED' | 'DIVORCED' | 'WIDOWED'`, `marriedDate?: string`, `claimForMe?: boolean`.
     - Cập nhật `PersonsService.create()`:
       - Tự động kiểm tra cross-tenant cho cha/mẹ và người phối ngẫu (chặn HTTP 400 nếu chọn người ngoài cây).
       - Tính toán thế hệ `generation` kế thừa tự động từ thế hệ cao nhất của cha/mẹ + 1 hoặc từ người phối ngẫu.
       - Ủy quyền tạo quan hệ `PARENT_CHILD` và `SPOUSE` qua `RelationshipsService.create()`, kích hoạt cycle detection, kiểm tra trùng lặp và tính toán lại thứ bậc toàn phả hệ.
       - Tự động rollback và đền bù nguyên tử nếu tạo quan hệ hoặc tự gán thất bại.
       - Ghi nhận đầy đủ audit log `PERSON.CREATE`, `RELATIONSHIP.CREATE`, `MEMBER_PERSON.CLAIM`.
  2. **Workstream E.2: Backend Self-Claim & Owner Link API**:
     - Cung cấp endpoint `POST /family-trees/:ftId/claim` (và alias `POST /family-trees/:ftId/members/claim`) trong `MembershipsController` / `DirectClaimController`:
       - Cho phép thành viên tự gán vào node `UNCLAIMED` trên cây.
       - Chống double-claim: từ chối 409 Conflict nếu node đã có người claim hoặc tài khoản đã liên kết node khác.
       - Chống cross-tenant: trả về 404 Not Found nếu node không thuộc cây.
       - Chặn người ngoài: trả về 403 Forbidden nếu không có active membership.
     - Cung cấp endpoint `PATCH /family-trees/:ftId/members/:memberId/link-person` bảo vệ bởi `@FtRoles('OWNER')`:
       - Cho phép chủ cây gán node cho bất kỳ thành viên nào hoặc hủy gán (`personId: null`).
       - Chuyển node nguyên tử (Switch node from A to B): node cũ tự động hoàn nguyên về `UNCLAIMED`, node mới cập nhật `CLAIMED`.
       - Ghi nhận audit trail `MEMBER_PERSON.CLAIM`, `MEMBER_PERSON.LINK`, `MEMBER_PERSON.UNLINK`.
     - Đồng bộ thông tin `person` kèm thế hệ trong `MEMBERSHIP_SELECT` (`users.service.ts`) và `auth.service.ts`.
  3. **Workstream E.3: Frontend Unified Person Creation Modal (`FtPersons.tsx` & `FtTree.tsx`)**:
     - Bổ sung khối "🌳 Vị trí trong gia phả" trong Modal thêm nhân vật mới:
       - Lựa chọn Cha (Thế hệ trước), Mẹ (Thế hệ trước).
       - Lựa chọn Vợ / Chồng (Phối ngẫu) kèm tình trạng hôn nhân (Đã kết hôn / Ly hôn / Góa).
       - Checkbox "Gán nhân vật này là hồ sơ của tôi (Tôi là nhân vật này trên cây)" (chỉ hiển thị khi tài khoản chưa có node liên kết).
  4. **Workstream E.4: Frontend Self-Claim in Profile (`FtLayout.tsx`)**:
     - Hiển thị thông tin node đã liên kết ngay tại footer Sidebar góc dưới bên trái (`[Tên nhân vật] (Đời X)`).
     - Trong Modal hồ sơ cá nhân: bổ sung card "🌳 Vị trí của bạn trên cây gia phả":
       - Nếu đã liên kết: hiển thị tên nhân vật, thế hệ, trạng thái "✔ Đã liên kết", thông tin cha mẹ nếu có.
       - Nếu chưa liên kết: cảnh báo vàng nổi bật kèm dropdown "Chọn tôi là ai trên cây gia phả" từ danh sách node chưa gán (`UNCLAIMED`) và nút "Xác nhận liên kết"; hoặc liên kết nhanh "+ Tạo mới nhân vật trên cây gia phả và gán cho tôi".
  5. **Workstream E.5: Frontend Owner Member Management (`FtPersons.tsx` Tab 2)**:
     - Tại Tab 2 "Phân quyền tài khoản":
       - Hiển thị rõ node liên kết của từng thành viên kèm nút "Hủy gán" cho OWNER.
       - Nếu thành viên chưa có node: hiển thị dropdown chọn node chưa gán và nút "Gán" trực tiếp.
  6. **Workstream E.6: Verification & Test Closure**:
     - Xây dựng suite kiểm thử tích hợp tự động độc lập `backend/test/person-position-claim-audit.ts` bao phủ 41 assertions: **41/41 PASS 100%**.
     - Chạy lại các suites hồi quy: `member-profile-audit.ts` (8/8 PASS), `phase-b-audit.ts` (5/5 PASS), `security-audit.ts` (7/7 PASS), `content-milestones-audit.ts` (9/9 PASS).
     - Build thành công cả Backend (`tsc`) và Frontend (`tsc && vite build`).
- **File thay đổi**:
  - `backend/src/modules/relationships/relationships.module.ts`
  - `backend/src/modules/persons/persons.module.ts`
  - `backend/src/modules/persons/dto/person.dto.ts`
  - `backend/src/modules/persons/persons.service.ts`
  - `backend/src/modules/memberships/memberships.module.ts`
  - `backend/src/modules/memberships/memberships.controller.ts`
  - `backend/src/modules/memberships/memberships.service.ts`
  - `backend/src/modules/users/users.service.ts`
  - `backend/src/modules/auth/auth.service.ts`
  - `backend/test/person-position-claim-audit.ts`
  - `frontend/src/services/authStore.ts`
  - `frontend/src/pages/ft/FtPersons.tsx`
  - `frontend/src/pages/ft/FtTree.tsx`
  - `frontend/src/pages/ft/FtLayout.tsx`
  - `logs/CHANGELOG.md`
  - `walkthrough.md`
- **Kết quả kiểm thử**: 41/41 kịch bản Phase E audit PASS 100%. Tất cả các test suites hồi quy đều PASS 100%.

---

## [2026-09-07 22:05] - FEATURE & UI/UX: Hồ sơ bản thân, Danh bạ gia đình & Tái cấu trúc Menu Quản trị
### Thông tin
- **Người thực hiện**: AI (Principal Software Architect & Full-Stack Engineer)
- **Phạm vi**:
  1. **Hồ sơ bản thân (Góc dưới bên trái)**:
     - Thêm card hiển thị hồ sơ cá nhân và nút mở Modal sửa hồ sơ (ảnh đại diện, họ tên, nghề nghiệp, nơi ở hiện tại, số điện thoại, tiểu sử).
     - Backend API `PATCH /api/users/me`: Cập nhật user và tự động đồng bộ `avatar`, `bio` vào node `Person` liên kết trên cây gia phả.
  2. **Góc trên bên trái Sidebar**:
     - Tiêu đề cây gia phả xuống dòng tự nhiên, ngắt chữ (`break-words line-clamp-2`), không bị cắt dấu `...`.
     - Thêm ảnh đại diện gia phả (thumbnail 44x44px gradient họ mặc định). Chỉ người tạo cây (`OWNER`) mới thấy nút máy ảnh và có quyền tải lên / đổi ảnh đại diện gia phả.
  3. **Tái sắp xếp Menu Navigation**:
     - Thứ tự chuẩn hóa: `Tổng quan` -> `Tin tức` -> `Sự kiện` -> `Cây gia phả` -> `Thành viên` -> `Nhân vật` (Chỉ `OWNER`) -> `Lời mời` -> `Cài đặt` (Chỉ `OWNER`).
  4. **Danh bạ thành viên (`/members`)**:
     - Mọi thành viên đều xem được.
     - Hiển thị dấu ngoặc nguồn gốc: `(Đời X · Con của: Cha & Mẹ)`.
     - Thanh tìm kiếm theo họ tên, email, con của ai, nghề nghiệp, nơi ở.
     - Bộ lọc "Phân loại theo gia đình": chọn `Gia đình của [Người đứng đầu]` để chỉ lọc ra vợ chồng và con cái của người đó.
     - Click vào bất kỳ thành viên nào mở Modal chi tiết hồ sơ cá nhân và quan hệ gia đình.
     - Chuyển các nút đổi vai trò và xóa thành viên khỏi trang này sang trang Quản trị Nhân vật.
  5. **Quản trị Nhân vật (`/persons`)**:
     - Phân quyền: Chỉ người tạo cây (`OWNER`) mới nhìn thấy và truy cập được.
     - Tích hợp 2 tab: "Nhân vật trên cây" (CRUD Person) và "Phân quyền tài khoản" (đổi vai trò, xóa thành viên khỏi cây).
  6. **Kiểm thử tự động & Hồi quy**:
     - Tạo bộ kiểm thử `backend/test/member-profile-audit.ts` bao phủ 8 kịch bản (8/8 PASS 100%).
     - Chạy lại các bộ test hồi quy: Security Phase A (7/7 PASS), Content Phase D (9/9 PASS), Tree Interaction Phase C.3 (10/10 PASS).
     - Build thành công cả Backend (`tsc`) và Frontend (`tsc && vite build`).
- **File thay đổi**:
  - `backend/src/modules/users/dto/update-profile.dto.ts`
  - `backend/src/modules/users/users.service.ts`
  - `backend/src/modules/users/users.controller.ts`
  - `backend/src/modules/memberships/memberships.service.ts`
  - `backend/test/member-profile-audit.ts`
  - `frontend/src/services/authStore.ts`
  - `frontend/src/pages/ft/FtLayout.tsx`
  - `frontend/src/pages/ft/FtMembers.tsx`
  - `frontend/src/pages/ft/FtPersons.tsx`
  - `THONG_TIN_TAI_KHOAN_MAU.md`: Tạo tài liệu hướng dẫn đăng nhập và thông tin tài khoản mẫu chi tiết.
  - `README.md`: Thêm liên kết tới tài liệu tài khoản mẫu.
  - `docs/plans/plan-member-profile-and-ui-reorg.md`
  - `walkthrough.md`
- **Kết quả kiểm thử**: 8/8 kịch bản `member-profile-audit` PASS. Tất cả các test suites hồi quy đều PASS 100%.

---

## [2026-09-07 21:20] - CONTENT & AUDIT: Triển khai Phase D — Nghiệm thu Tích hợp, Kiểm thử Hồi quy & Đóng Module Tin tức – Sự kiện – Cột mốc
### Thông tin
- **Người thực hiện**: AI (Principal Software Architect & Full-Stack Engineer)
- **Phạm vi**:
  1. Kiểm chứng và hoàn tất Module Cột mốc lịch sử (`Milestones`), Tin tức (`News`), Sự kiện (`Events`).
  2. Phát hiện và sửa lỗi payload persistence trong `backend/src/modules/content/content.service.ts` (`delete payload.createdBy` khi tạo `NewsItem` do schema dùng `authorId`).
  3. Xây dựng suite kiểm thử tích hợp tự động độc lập `backend/test/content-milestones-audit.ts` bao phủ 9 kịch bản:
     - D2.1. Milestone RBAC: VIEWER/EDITOR bị chặn 403; ADMIN/OWNER thêm/sửa/xóa thành công.
     - D2.2. Milestone Tenant Isolation: Cây B không xem được mốc Cây A; PUT/DELETE chéo cây nhận 404; dữ liệu Cây A an toàn tuyệt đối.
     - D2.3. News Draft Privacy: Tin nháp chỉ ADMIN/OWNER thấy; VIEWER/EDITOR/Anonymous hoàn toàn không thấy.
     - D2.4. News Publish Workflow: Endpoint publish kích hoạt cờ DB và hiển thị tin tức tức thời cho VIEWER.
     - D2.5. News Modification RBAC: EDITOR và VIEWER cố sửa/xóa/xuất bản nhận 403 Forbidden.
     - D2.6. Event RBAC & Custom Type: Lưu trữ chính xác loại sự kiện `OTHER` kèm `customType: "Mừng thọ cụ cố"`; EDITOR/VIEWER bị chặn 403.
     - D2.7. Event Tenant Isolation: Thao tác sự kiện chéo cây nhận 404, không rò rỉ dữ liệu.
     - D2.8. Lunar Date Accuracy: Kiểm chứng độ chính xác thuật toán lịch âm (`convertSolarToLunar`, `formatLunarDate`) với mốc thiên văn cố định (Tết Bính Ngọ 2026, Rằm tháng Giêng 2026, Tết Ất Tỵ 2025).
     - D2.9. Database State Verification: Kiểm chứng trực tiếp số lượng bản ghi và tính toàn vẹn trường dữ liệu trong PostgreSQL.
  4. Chạy toàn bộ các bộ test hồi quy (Regression suites): Phase A (7/7 PASS), Phase B (5/5 PASS), Phase C.1 (9/9 PASS), Phase C.2 (8/8 PASS), Phase C.3 (10/10 PASS), Phase D (9/9 PASS).
  5. Kiểm chứng biên dịch sản phẩm: Backend build (`tsc`) PASS, Frontend build (`tsc && vite build`) PASS, Prisma schema validate PASS.
- **File thay đổi**:
  - `backend/src/modules/content/content.service.ts`: Xóa trường `createdBy` thừa khi tạo `NewsItem` để khớp với schema Prisma.
  - `backend/test/content-milestones-audit.ts`: Bộ kiểm thử tích hợp tự động cho Phase D.
  - `docs/plans/plan-news-events-milestones.md`: Cập nhật trạng thái nghiệm thu hoàn thành (DONE).
  - `README.md`: Bổ sung module Cột mốc, Tin tức, Sự kiện vào danh mục API và bảng ma trận phân quyền RBAC.
- **Kết quả kiểm thử**: 9/9 kịch bản Phase D PASS 100%. Toàn bộ regression suites đều đạt PASS 100%.

---

## [2026-09-07 20:50] - INTERACTION & UX: Triển khai Phase C.3 — Tương tác Chỉnh sửa Quan hệ trên Cây Gia phả
### Thông tin
- **Người thực hiện**: AI (Principal Software Architect & Full-Stack Engineer)
- **Phạm vi**:
  1. Hiện thực hóa chức năng tạo và gỡ bỏ quan hệ vợ/chồng (`SPOUSE`) trực tiếp từ Drawer chi tiết nhân vật trên UI Cây gia phả.
  2. Bổ sung Modal chọn người phối ngẫu từ phả hệ kèm bộ lọc thông minh (loại trừ chính mình và các phối ngẫu hiện có).
  3. Bổ sung Hộp thoại xác nhận gỡ bỏ quan hệ với cảnh báo an toàn dữ liệu ("Chỉ gỡ liên kết quan hệ, hồ sơ nhân vật được giữ nguyên").
  4. Cơ chế chống double-submit (mutex/in-flight guard) và phím tắt trợ năng `Escape`.
  5. Viết suite kiểm thử 10 kịch bản tương tác và toàn vẹn phả hệ `frontend/test/tree-interaction.test.ts`.
- **File thay đổi**:
  - `frontend/src/pages/ft/FtTree.tsx`: Tích hợp các modal, dialog, handler thêm/xóa quan hệ vợ chồng, drawer controls.
  - `frontend/test/tree-interaction.test.ts`: Bộ kiểm thử tự động 10 kịch bản tương tác (10/10 PASS).
- **Kết quả kiểm thử**: 10/10 kịch bản tương tác C.3 PASS 100%.

---

## [2026-09-07 14:10] - DATABASE & DOMAIN: Triển khai Phase B — Toàn vẹn CSDL & Quan hệ Phả hệ
### Thông tin
- **Người thực hiện**: AI (Principal Software Architect & Database Engineer)
- **Phạm vi**:
  1. Chuyển đổi an toàn từ `prisma db push` sang Prisma Migration chuẩn hóa với baseline `0_init`.
  2. Bổ sung PostgreSQL Partial Unique Index: `UNIQUE(familyTreeId) WHERE role = 'OWNER'`.
  3. Bổ sung PostgreSQL Partial Unique Index cho cặp hôn phối chuẩn hóa: `UNIQUE(familyTreeId, LEAST(partnerAId, partnerBId), GREATEST(partnerAId, partnerBId)) WHERE type = 'SPOUSE'`.
  4. Nâng cấp ràng buộc toàn vẹn quan hệ (Relationship Integrity): chặn tự hôn phối, chặn cha-con với chính mình, chặn cross-tree.
  5. Viết suite kiểm thử Concurrency (Race conditions) và kiểm tra không hồi quy (No regression).
- **File thay đổi**:
  - `backend/prisma/migrations/0_init/migration.sql`: Baseline migration schema hiện tại (áp dụng qua `prisma migrate resolve --applied 0_init`).
  - `backend/prisma/migrations/20260907140500_owner_and_spouse_unique_indexes/migration.sql`: Migration thêm 2 partial unique index DB-level (áp dụng qua `prisma migrate deploy`).
  - `backend/src/modules/relationships/relationships.service.ts`: Bổ sung kiểm tra trùng lặp SPOUSE ở application-level và mapping lỗi P2002.
  - `backend/test/phase-b-audit.ts`: Bộ kiểm thử tích hợp tự động cho Phase B (Owner uniqueness, Spouse uniqueness, Relationship domain, Concurrency race conditions, Cross-tree integrity).
- **Kết quả kiểm thử**: Tất cả các kịch bản Phase B (B2, B3, B4, B5, B6) và Phase A regression đều PASS 100%. Prisma validation & migration status đều sạch.

---

## [2026-09-07 12:40] - SECURITY: Triển khai Phase A — Vá triệt để 3 lỗ hổng bảo mật trọng yếu
### Thông tin
- **Người thực hiện**: AI (Principal Software Architect & Security Engineer)
- **Phạm vi**: 
  1. Vá lỗ hổng rò rỉ password hash qua `GET /users/:id` (IDOR + Information Disclosure).
  2. Vá lỗ hổng chiếm đoạt lời mời (Invitation Hijacking) qua xác thực `targetEmail` bắt buộc.
  3. Mở quyền truy cập đọc ẩn danh an toàn cho cây `PUBLIC` (Public Tree Read-Only) qua `OptionalJwtAuthGuard`.
- **File thay đổi**:
  - `backend/src/modules/users/users.service.ts`: Khai báo `SAFE_USER_SELECT`, `findById` không bao giờ select `password`.
  - `backend/src/modules/users/users.controller.ts`: Chặn `GET /users/:id`, chỉ `SUPER_ADMIN` hoặc chính chủ mới có quyền xem, trả về safe projection.
  - `backend/src/modules/invitations/invitations.service.ts`: Hàm `accept()` lấy `currentUser` tươi từ DB, kiểm tra `targetEmail` case-insensitive, ném `403 Forbidden` nếu không khớp.
  - `backend/src/common/guards/ft-membership.guard.ts`: Ưu tiên tuyệt đối `request.params.ftId`, chặn body override khi route đã có định danh tenant.
  - `backend/src/modules/relationships/relationships.controller.ts` & `relationships.service.ts`: Mở `tree-data` cho `OptionalJwtAuthGuard`, mask thông tin người sống nếu là `publicRead`. Bảo vệ mutation bằng `JwtAuthGuard`.
  - `backend/src/modules/persons/persons.controller.ts` & `persons.service.ts`: Mở `list`, `search`, `getOne` cho `OptionalJwtAuthGuard`, mask thông tin người sống ở chế độ công khai. Bảo vệ mutation bằng `JwtAuthGuard`.
  - `backend/src/modules/content/content.controller.ts`: Mở `list` events & news cho `OptionalJwtAuthGuard`, mutation giữ `JwtAuthGuard`.
  - `backend/src/modules/milestones/milestones.controller.ts`: Mở `list` cho `OptionalJwtAuthGuard`, mutation giữ `JwtAuthGuard`.
  - `backend/tsconfig.json`: Exclude thư mục `test` khỏi production compilation.
  - `backend/test/security-audit.ts`: Tạo bộ kiểm thử tích hợp tự động kiểm chứng 7 kịch bản an ninh (Scenarios A - G).
- **Kết quả kiểm thử**: Tất cả các kịch bản A, B, C, D, E, F, G đều PASS 100%. TypeScript build sạch (`tsc` exit code 0).

---

## [2026-08-30 15:55] - MAJOR: Nền tảng Đa Gia phả (Multi-Tenant FamilyTree) — kiến trúc mới toàn diện
### Thông tin
- **Người thực hiện**: AI (Principal Software Architect)
- **Phạm vi**: Xây lại mô hình dữ liệu & API theo hướng mỗi gia đình một "workspace" độc lập. Hai gia phả cùng họ (VD: 2 nhánh họ Lê) hoàn toàn tách biệt — họ chỉ là metadata.
- **File thay đổi chính**:
  - `backend/prisma/schema.prisma` (Xóa model cũ: User+Member đơn cây; Thay bằng: `FamilyTree`, `FamilyTreeMember` (role OWNER/ADMIN/EDITOR/VIEWER), `Person` (accountStatus UNCLAIMED/INVITED/CLAIMED), `Relationship` (PARENT_CHILD đa cha + SPOUSE đa hôn phối), `Invitation` (token + claim Person), `AuditLog`, NewsItem/Event gắn tenant)
  - Gỡ TypeORM khỏi `app.module.ts` (tránh double source-of-truth với `synchronize:true`)
  - `backend/src/common/guards/ft-membership.guard.ts` (MỚI — tenant isolation ở tầng API, resolve :ftId + check role qua `@FtRoles`)
  - `backend/src/common/audit/` (MỚI — AuditService ghi DB: who/what/before/after/familyTree)
  - Modules mới: `family-trees/` (CRUD + privacy + settings + transfer-ownership), `persons/`, `relationships/` (chống vòng huyết thống + tự tính generation), `memberships/` (đổi role/kick), `invitations/` (mời gắn Person → accept/reject/claim), `content/` (events/news theo tenant)
  - Xóa modules cũ: `members/`, `family-tree/`, `news/`, `events/`, `milestones/`
  - Auth: register nhận `fullName`, role rút về USER/SUPER_ADMIN; `/auth/me` trả memberships
  - `prisma/seed.ts` (3 gia phả demo: le-a PRIVATE, le-b PUBLIC, nguyen-minh; 2 nhánh Lê độc lập)
  - Frontend: Landing đa gia phả, `/dashboard` (cards + switcher), `/f/:ftId/*` (Overview/Tree/Persons/Members/Invitations/Events/Settings), `CoupleTreeCanvas` (d3: cặp vợ chồng ⚭ + top-down + zoom/pan/search/highlight), JoinTree claim-flow "Đây là tôi"
- **Kiểm thử đã chạy (tất cả PASS)**:
  - Scenario A/E: khuong chỉ thấy le-a; discover chỉ trả le-b (PUBLIC)
  - Anon: le-b detail 200 / le-a 401; cross-tenant hoa→le-a persons 403
  - Scenario C: preview invite → minh accept → CLAIM node "Cậu 2" (không trùng Person) → dup accept 409
  - Scenario F: minh = OWNER nguyen-minh + EDITOR le-a (multi-tree)
  - Cycle PARENT_CHILD → 400; EDITOR delete/settings → 403 sau fix guard; audit INVITATION.ACCEPT/PERSON.CREATE ghi DB
  - `tsc` backend & frontend sạch; `vite build` thành công; curl: frontend 200, discover 200, login 201
- **Lý do**: Chuyển từ app "1 dòng họ" sang nền tảng cho vô số gia đình độc lập (multi-tenant, API-first, mobile-ready).
- **Lưu ý migration**: DB dev-only → `prisma db push` tạo schema mới; chạy `npm run db:seed` để có dữ liệu demo. Backup cũ: `logs/db-backup-pre-multitenant.sql`.

---


## [2026-07-22 13:28] - Bugfix: Giải quyết lỗi payload size lớn (413), sửa đổi whitelisting pipe và vá trường hợp tải ảnh Base64 rỗng
### Thông tin
- **Người thực hiện**: AI (Principal Software Architect & Security Engineer)
- **File thay đổi**:
  - Tạo mới: `.gitignore` (Tệp cấu hình chặn rò rỉ file môi trường tại thư mục gốc)
  - Tạo mới: `backend/.eslintrc.js` & `frontend/.eslintrc.cjs` (Cung cấp cấu hình ESLint chuẩn hóa dự án)
  - Cập nhật: `backend/src/main.ts` (Cấu hình Express body-parser size limit lên `10mb` và bỏ `forbidNonWhitelisted: true` để tránh lỗi 400 cho các tham số dư thừa của client)
  - Cập nhật: `backend/src/modules/members/dto/create-member.dto.ts` & `update-member.dto.ts` (Sử dụng `@ValidateIf` trên avatar để bỏ qua regex check khi ảnh rỗng hoặc là URL tĩnh không đổi)
  - Cập nhật: `backend/src/common/interceptors/audit.interceptor.ts` (Bảo mật tối đa log hệ thống, tự ẩn mọi khóa chứa password, token, secret, auth, cookie, credential)
- **Mô tả**: Khắc phục triệt để lỗi `413 Payload Too Large` khi tải ảnh thành viên lên bằng cách nâng giới hạn Express body lên 10MB. Sửa các lỗi `400 Bad Request` khi gửi sự kiện và tin tức ("property createdBy/publishedAt should not exist") do bộ lọc whitelisting quá khắt khe, đồng thời sửa lỗi không cho lưu hồ sơ dòng họ khi ảnh trống. Tạo ESLint cấu hình để hai lệnh lint chạy thành công 100%.
- **Lý do**: Sửa đổi nâng cao độ tương thích API và sửa các lỗi phát sinh thực tế trong luồng nghiệp vụ phả hệ.

---

## [2026-07-22 12:16] - Security & Performance: Kiểm toán cấp Doanh nghiệp Phase 2 & Triển khai cơ chế tự vá phả hệ (Self-Healing)
### Thông tin
- **Người thực hiện**: AI (Principal Software Architect & DevSecOps Lead)
- **File thay đổi**:
  - Tạo mới: `.agents/AGENTS.md` (Lưu quy tắc an toàn của Agent bảo vệ ổ đĩa và kiểm duyệt các lệnh nhạy cảm)
  - Cập nhật: `backend/src/modules/auth/dto/register.dto.ts` (Nâng độ dài mật khẩu tối thiểu đăng ký lên 8 ký tự theo tiêu chuẩn bảo mật)
  - Cập nhật: `backend/src/modules/auth/auth.controller.ts` & `auth.service.ts` (Thêm API `POST /auth/logout` và lưu vết Audit)
  - Cập nhật: `backend/src/modules/members/members.service.ts` (Tích hợp `OnModuleInit` chạy quét tự phục hồi `repairDatabaseIntegrity` để sửa lỗi liên kết vòng/lệch thế hệ phả hệ, và wrap cập nhật đệ quy trong `prisma.$transaction`)
  - Cập nhật: `backend/src/main.ts` (Mở rộng CORS hỗ trợ cổng fallback 3001 cho Vite dev server)
  - Cập nhật: `backend/.env` (Di chuyển port cơ sở dữ liệu sang 5445 để tránh xung đột cổng hệ thống WinNAT/Hyper-V)
  - Cập nhật: `frontend/src/pages/FamilyTree.tsx` (Memoize hàm dựng cây bằng `useMemo` để loại bỏ lag render)
  - Cập nhật: `frontend/src/pages/Members.tsx` (Memoize mảng lọc tìm kiếm thành viên bằng `useMemo`)
- **Mô tả**: Vá toàn diện lỗi bất nhất giao dịch đệ quy CSDL bằng cách đóng gói các thao tác ghi thế hệ con cháu vào trong Prisma Transaction. Phát triển thành công tính năng tự quét và sửa lỗi dữ liệu (Self-Healing) khi khởi động ứng dụng để ngắt các liên kết vòng lặp phả hệ và sửa lệch đời. Cải thiện hiệu năng render của React client bằng useMemo, và cấu hình an toàn cổng port CSDL 5445 khi cổng 5432 mặc định bị chiếm dụng bởi Windows Hyper-V.
- **Lý do**: Triển khai các tiêu chuẩn tối ưu hóa hiệu năng, an ninh và phòng ngừa rủi ro CSDL cho môi trường vận hành lớn (Enterprise Production Ready).

---

## [2026-07-21 15:34] - Security: Kiểm toán an ninh toàn diện và Vá lỗi hệ thống phả hệ Production
### Thông tin
- **Người thực hiện**: AI (Software Architect & Security Engineer)
- **File thay đổi**:
  - Tạo mới: `backend/src/common/guards/roles.guard.ts` & `decorators/roles.decorator.ts` (Hệ thống phân quyền vai trò)
  - Tạo mới: `backend/src/common/interceptors/audit.interceptor.ts` (Interceptor ghi nhật ký kiểm toán)
  - Tạo mới: `/dto` folders & files cho `members`, `news`, `events` (Tạo DTO kiểm duyệt đầu vào an toàn)
  - Cập nhật: `backend/prisma/schema.prisma` (Thêm chỉ mục index cho `parentId` tăng hiệu năng phả hệ)
  - Cập nhật: `backend/src/app.module.ts` (Đăng ký giới hạn cuộc gọi ThrottlerModule chống brute-force)
  - Cập nhật: `backend/src/main.ts` (Tích hợp Helmet, Compression, ValidationPipe whitelisting, global AuditInterceptor)
  - Cập nhật: `backend/src/modules/members/members.controller.ts` (Áp dụng RolesGuard, DTOs và chống sửa chéo IDOR)
  - Cập nhật: `backend/src/modules/members/members.service.ts` (Ngăn tham chiếu vòng phả hệ, tự tính generation, chặn xóa thành viên có con)
  - Cập nhật: `backend/src/modules/news/news.controller.ts` (Áp dụng RolesGuard, DTOs và sửa lỗi tác giả `user.id`)
  - Cập nhật: `backend/src/modules/events/events.controller.ts` (Áp dụng RolesGuard, DTOs và sửa lỗi người tạo `user.id`)
- **Mô tả**: Vá toàn diện lỗ hổng phân quyền (Broken Access Control) và sửa chéo dữ liệu (IDOR). Khắc phục lỗi crash 500 do gán nhầm định danh `user.sub` thay vì `user.id`. Giải quyết các lỗi logic phả hệ: chặn đệ quy vô hạn (Circular Ancestry Loop), tự động hóa tính thế hệ của con cháu, chặn xóa thành viên đang có nhánh liên kết. Nâng cấp các chỉ mục database, nén Gzip, và kích hoạt Helmet bảo mật HTTP Header.
- **Lý do**: Đảm bảo an ninh, tính toàn vẹn dữ liệu phả hệ và nâng cấp hệ thống đạt tiêu chuẩn sẵn sàng vận hành Production.

---

## [2026-07-21 15:15] - Bugfix: Bản vá toàn diện lỗi nhãn nhập liệu, lỗi spacing tiếng Việt tiêu đề & lưới nền Mesh Grid + Ambient Glows
### Thông tin
- **Người thực hiện**: AI
- **File thay đổi**:
  - Cập nhật: `backend/src/modules/auth/auth.controller.ts` (Loại bỏ LocalAuthGuard thừa ở route đăng nhập)
  - Cập nhật: `frontend/src/index.css` (Cưỡng chế padding cho input-modern kèm icon, ánh xạ toàn bộ .font-serif sang Inter, nâng cấp lưới Mesh Grid 60px)
  - Cập nhật: `frontend/src/components/Layout.tsx` (Bổ sung 3 dải sáng phát sáng mờ Ambient Glows pastel đa chiều, động ở nền Layout)
- **Mô tả**: Sửa lỗi đè nhãn/icon trong ô nhập liệu Đăng nhập & Đăng ký. Giải quyết triệt để lỗi cách dấu tiếng Việt trên các tiêu đề do lớp `font-serif` bị code cứng trong các file JSX. Thiết kế nền lưới Mesh Grid cao cấp kết hợp dải sáng Ambient Glows mịn màng phong cách Vercel/Linear ở nền trang chủ và các trang khác, giúp loại bỏ hoàn toàn cảm giác nền trắng đơn điệu.
- **Lý do**: Sửa đổi trải nghiệm người dùng theo các báo cáo thực tế, mang lại giao diện hoàn hảo và chuyên nghiệp.

---

## [2026-07-21 11:42] - Feature: Hiện đại hóa toàn diện giao diện Frontend theo phong cách SaaS 2026 Tối Giản (Vercel, Apple, Linear)
### Thông tin
- **Người thực hiện**: AI
- **File thay đổi**:
  - Tạo mới: `frontend/src/utils/cn.ts` (Hàm tiện ích gộp class Tailwind)
  - Tạo mới: `frontend/src/components/ThemeToggle.tsx` (Component chuyển đổi giao diện Sáng/Tối)
  - Cập nhật: `frontend/tailwind.config.js` (Thêm Dark Mode 'class', màu sắc Vercel/Apple, plugin tailwindcss-animate)
  - Cập nhật: `frontend/src/index.css` (Khai báo biến CSS cho Light/Dark mode, premium-card, glass-panel, custom scrollbar)
  - Cập nhật: `frontend/src/components/Layout.tsx` (Làm lại thanh điều hướng kính mờ responsive, thêm ThemeToggle, tối giản hóa Footer)
  - Cập nhật: `frontend/src/components/Loading.tsx` (Làm lại màn hình chờ tối giản Vercel)
  - Cập nhật: `frontend/src/pages/Home.tsx` (Làm lại Hero section, các widget stats dùng skeleton loaders, mốc lịch sử)
  - Cập nhật: `frontend/src/pages/Members.tsx` (Redesign card thành viên, modal chi tiết kính mờ, form thêm sửa, thêm skeletons)
  - Cập nhật: `frontend/src/pages/FamilyTree.tsx` (Thiết kế lại cây phả hệ với các đường line mảnh kết nối, click co/giãn các đời bằng Framer Motion)
  - Cập nhật: `frontend/src/pages/News.tsx` & `Events.tsx` (Redesign dòng thời gian Linear, timeline, CRUD modals, thêm tag)
  - Cập nhật: `frontend/src/pages/Login.tsx` & `Register.tsx` (Modernize giao diện login/register card tối giản)
  - Cập nhật: `backend/tsconfig.json` (Thêm exclude "prisma" để sửa lỗi biên dịch tsc khi chạy build)
- **Mô tả**: Tái thiết kế toàn diện giao diện từ phong cách màu rực cũ sang giao diện SaaS 2026 tối giản, tinh tế của Vercel/Apple/Linear. Hỗ trợ Dark Mode đồng bộ. Tăng cường hoạt ảnh mượt mà bằng Framer Motion, hiệu ứng kính mờ (glassmorphism) và khung xương tải dữ liệu (skeletons) chống màn hình trắng. Sửa lỗi biên dịch TypeScript của backend và frontend, đảm bảo cả 2 phần biên dịch thành công 100%.
- **Lý do**: Hiện đại hóa giao diện người dùng theo yêu cầu cao cấp, nâng cao trải nghiệm người dùng (UX) và bảo đảm tính thẩm mỹ chuyên nghiệp của sản phẩm.

---

## [2026-07-16 16:05] - Feature: Triển khai chức năng ảnh đại diện thành viên, sửa lỗi Header & đồng bộ dữ liệu thật
### Thông tin
- **Người thực hiện**: AI
- **File thay đổi**:
  - Tạo mới: `frontend/src/services/api.ts` (Thiết lập Axios client kết nối API)
  - Tạo mới: `frontend/src/services/authStore.ts` (Thiết lập Zustand auth store quản lý token)
  - Cập nhật: `frontend/src/components/Layout.tsx` (Tách pattern wave để Header không bị trong suốt)
  - Cập nhật: `frontend/src/pages/Members.tsx` (Chuyển sang sử dụng API thật, hỗ trợ CRUD thành viên, chọn ảnh chuyển sang Base64)
  - Cập nhật: `frontend/src/pages/FamilyTree.tsx` (Xây dựng cây phả hệ động từ danh sách thành viên API, hiển thị avatar)
  - Cập nhật: `frontend/src/pages/Home.tsx` (Tính toán số liệu thống kê dòng tộc động từ dữ liệu thật)
  - Cập nhật: `frontend/src/pages/News.tsx` & `Events.tsx` (Kết nối API thật, hỗ trợ CRUD tin tức/sự kiện dành cho admin)
  - Cập nhật: `frontend/src/pages/Login.tsx` & `Register.tsx` (Tích hợp đăng nhập/đăng ký thật)
  - Cập nhật: `backend/src/modules/members/members.controller.ts` (Cho phép GUEST xem công khai danh sách và cây thành viên)
  - Cập nhật: `backend/src/modules/auth/auth.service.ts` (Tự động khởi tạo bản ghi Member khi đăng ký tài khoản)
  - Sửa lỗi biên dịch TS backend trong các file (`app.module.ts`, `jwt.strategy.ts`, `family-tree.service.ts`, `auth.controller.ts`)
- **Mô tả**: Sửa triệt để lỗi Header trong suốt. Chuyển toàn bộ ứng dụng từ dữ liệu mock tĩnh sang gọi API thật bất đồng bộ qua React Query và Axios. Hỗ trợ chọn ảnh đại diện cho thành viên, chuyển thành chuỗi Base64 và lưu trữ trực tiếp vào cột `avatar` của bảng `members`. Cho phép người dùng GUEST chưa đăng nhập vẫn có thể đọc dữ liệu cây gia phả.
- **Lý do**: Kết nối hoàn chỉnh Frontend và Backend, đáp ứng yêu cầu dữ liệu thực tế và tải ảnh đại diện của khách hàng.

---

## [2026-07-16 12:51] - Refactor: Tái cấu trúc docs/ thành dạng module
### Thông tin
- **Người thực hiện**: AI
- **File thay đổi**:
  - Xóa: `docs/` cũ (rule_AI.md, plan.md, architecture.md — 3 file cấp 1)
  - Tạo mới: `docs/rules/rule_AI.md` — Quy tắc phát triển
  - Tạo mới: `docs/plans/plan.md` — Kế hoạch phát triển
  - Tạo mới: `docs/architecture/architecture.md` — Kiến trúc hệ thống
  - Tạo mới: `docs/guides/setup-guide.md` — Hướng dẫn cài đặt
  - Cập nhật: `README.md` — Phản ánh cấu trúc mới
  - Cập nhật: `logs/CHANGELOG.md` — Ghi log thay đổi
- **Mô tả**: Chuyển docs/ từ 3 file cấp 1 sang cấu trúc thư mục module: `rules/`, `plans/`, `architecture/`, `guides/`. Mỗi category là một thư mục riêng, dễ mở rộng khi dự án lớn (thêm file mới không làm quá tải).
- **Lý do**: Thiết kế scalable cho dự án dài hạn, tránh quá tải file MD khi dự án phát triển.

---

## [2026-07-16 12:45] - Refactor: Dọn dẹp & tái cấu trúc lần 1
### Thông tin
- **Người thực hiện**: AI
- **File thay đổi**:
  - Xóa: `project.json`, `prompt-output.md`, `validation-report.json`
  - Xóa: `artifacts/`, `reports/`, `tasks/`, `memory/`, `context/` (toàn bộ thư mục)
  - Xóa: `docs/` cũ (api.md, architecture.md, changelog.md, data-model.md, decisions.md, deployment.md, features.md, requirements.md, testing.md)
  - Tạo mới: `docs/rule_AI.md` — Quy tắc AI & phát triển
  - Tạo mới: `docs/plan.md` — Kế hoạch phát triển
  - Tạo mới: `docs/architecture.md` — Kiến trúc hệ thống
  - Tạo mới: `logs/CHANGELOG.md` — Nhật ký thay đổi
  - Cập nhật: `README.md`
- **Mô tả**: Dọn dẹp file auto-generated, tái cấu trúc docs, thiết lập logging bắt buộc
- **Lý do**: Tối ưu cấu trúc dự án, chuẩn hóa documentation

---

## [2026-07-16 15:11] - Feature: UI Redesign — Gia Phả Miền Nay
### Thông tin
- **Người thực hiện**: AI
- **File thay đổi**:
  - Nâng cấp: `frontend/src/pages/Register.tsx` — Glassmorphism card, icons, validation
  - Nâng cấp: `frontend/src/pages/Members.tsx` — Card view, avatar initials, search, filter gender, modal detail
  - Nâng cấp: `frontend/src/pages/FamilyTree.tsx` — Vertical tree, expand/collapse, gender colors, connector lines, modal
  - Nâng cấp: `frontend/src/pages/News.tsx` — Card gradient header, date badge, modal, share/like buttons
  - Nâng cấp: `frontend/src/pages/Events.tsx` — Timeline view, event type icons/colors, mobile layout, modal
  - Cập nhật: `docs/plans/plan-ui-redesign.md` — Mark all items complete
  - Cập nhật: `logs/CHANGELOG.md` — Ghi log thay đổi
- **Mô tả**: Tái thiết kế toàn bộ giao diện frontend với phong cách "Gia Phả Miền Nay" — truyền thống Việt Nam (đỏ-vàng, hoa văn sen, font serif) kết hợp hiện đại (glassmorphism, gradient, animation). Members chuyển từ table sang card view. Family tree vẽ lại dạng vertical tree. News có gradient header với date badge. Events có timeline view dọc với icons phân loại.
- **Lý do**: Cải thiện UI/UX, mang bản sắc Việt Nam, hiện đại và dễ dùng hơn.

---

## [2026-07-16 15:15] - Feature: Chuyển theme sang "Gia Phả Miền Nam"
### Thông tin
- **Người thực hiện**: AI
- **File thay đổi**:
  - Cập nhật: `frontend/src/index.css` — Theme màu miền Nam (sen, mai, river, dat) + backward compatibility
  - Cập nhật: `frontend/src/components/Layout.tsx` — Header gradient xanh dương sông nước, icon cây dừa, pattern sóng
  - Cập nhật: `frontend/src/components/Loading.tsx` — Icon Palmtree, màu miền Nam
  - Cập nhật: `docs/plans/plan-ui-redesign.md` — Cập nhật kế hoạch miền Nam
  - Cập nhật: `logs/CHANGELOG.md` — Ghi log thay đổi
- **Mô tả**: Chuyển toàn bộ theme từ "đỏ-vàng Bắc Bộ" sang "miền Tây Nam Bộ" với: vàng hoa mai (mai), xanh dương sông nước (river), hồng sen Đồng Tháp (sen), nâu đất mái ngói (dat). Thêm pattern nón lá & sóng nước Mekong. Tất cả các page còn lại tự động cập nhật qua CSS variable aliases.
- **Lý do**: Khách hàng yêu cầu "gia phả miền Nam" — mang bản sắc văn hóa sông nước miền Tây.

---

## [2026-07-16 15:32] - Fix: Thêm thiếu file cấu hình Tailwind CSS
### Thông tin
- **Người thực hiện**: AI
- **File thay đổi**:
  - Tạo mới: `frontend/tailwind.config.js` — Khai báo content paths cho Tailwind
  - Tạo mới: `frontend/postcss.config.js` — Plugin tailwindcss + autoprefixer
  - Cập nhật: `logs/CHANGELOG.md` — Ghi log thay đổi
- **Mô tả**: Web chạy nhưng chỉ hiện text trần, không có CSS style. Nguyên nhân: thiếu 2 file cấu hình Tailwind (tailwind.config.js và postcss.config.js) nên Tailwind không biên dịch, tất cả Tailwind classes đều không hoạt động. Đã tạo 2 file cấu hình và restart Vite thành công.
- **Lý do**: Fix lỗi CSS không load, Tailwind cần cấu hình để biết paths quét và plugin để biên dịch.

---

## [2026-07-27 16:25] - Feature: Thêm chế độ Visual Mode (D3.js Radial Tree) cho trang Gia Phả + Cải thiện nền web miền Tây
### Thông tin
- **Người thực hiện**: AI
- **File thay đổi**:
  - Tạo mới: `frontend/src/components/family-tree/ToggleViewButton.tsx` — Nút chuyển đổi giữa Tree Mode và Visual Mode
  - Tạo mới: `frontend/src/components/family-tree/FamilyTreeCanvas.tsx` — Component D3.js radial tree với zoom/pan, animation, legend
  - Cập nhật: `frontend/src/pages/FamilyTree.tsx` — Thêm state `isVisualMode`, toggle button, render 1 trong 2 chế độ
  - Cập nhật: `frontend/src/index.css` — Thay mesh grid bằng pattern sóng nước Mekong + hoa sen cách điệu
  - Cập nhật: `frontend/src/components/Layout.tsx` — 4 ambient glow màu sắc miền Tây (sông nước, đồng ruộng, lúa, hoa sen)
  - Cập nhật: `frontend/package.json` — Thêm dependency `d3` và `@types/d3`
  - Tạo mới: `docs/plans/improve-family-tree-ui.md` — File plan chi tiết
- **Mô tả**: 
  - **Cây gia phả 2 chế độ:** Giữ nguyên Tree Mode (cây dọc expand/collapse) làm mặc định. Thêm Visual Mode dùng D3.js vẽ cây tỏa tròn (radial tree) với zoom/pan, animation fade-in, legend, tooltip, click vào node xem chi tiết.
  - **Nền web miền Tây:** Thay mesh grid generic bằng 3 lớp nền: sóng nước Mekong (SVG wave), hoa sen cách điệu, chấm bi hiện đại. Thêm 4 ambient glow màu xanh dương (sông nước), xanh lá (đồng ruộng), vàng (lúa), hồng (hoa sen) với animation pulse riêng biệt.
  - **Hotfix (27/07):** Sửa nền trắng toàn bộ trang — xóa `bg-background` khỏi Layout div + tất cả pages (Home, Members, FamilyTree, Events, News, Login, Register, Loading). Viết lại FamilyTreeCanvas dùng container ref + useEffect cleanup, bỏ legend/instructions để chỉ hiển thị cây thuần túy.
- **Lý do**: Nâng cao trải nghiệm trực quan cho cây gia phả, tạo bản sắc văn hóa miền Tây Nam Bộ cho giao diện web.

---

## Template cho mục mới

```markdown
## [YYYY-MM-DD HH:mm] - [Loại thay đổi: feature/fix/refactor/docs/config]
### Thông tin
- **Người thực hiện**: AI / [Tên developer]
- **File thay đổi**: [danh sách file]
- **Mô tả**: [chi tiết thay đổi]
- **Lý do**: [tại sao thay đổi]