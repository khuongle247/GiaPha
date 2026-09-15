# KẾ HOẠCH TOÀN DIỆN: THIẾT KẾ LẠI UI/UX TRANG CHỦ & HỆ THỐNG BACKGROUND AUTHENTICATION (PHONG CÁCH HERITAGE MODERNISM & MOTION DESIGN CHUYÊN NGHIỆP)

> **Tài liệu Kế hoạch Kỹ thuật & Thiết kế Giao diện (Phase G)**  
> **Nguyên tắc cốt lõi**: 70% Modern SaaS + 30% Vietnamese Heritage — Tin cậy, Ấm áp, Trang trọng, Hiện đại và Giàu Chiều Sâu.  
> **Cam kết kỹ thuật**: Tuyệt đối **KHÔNG sử dụng AI Image Generation** (không tạo PNG/JPG/WEBP bằng AI). 100% hình thái thị giác được kiến tạo bằng **CSS Gradients, SVG Line-art, SVG Patterns, CSS Masks, Blur, Opacity và Framer Motion**.

---

## A. Current-State Audit (Khảo Sát Hiện Trạng Codebase)

### 1. Trang Chủ Hiện Tại (`frontend/src/pages/Home.tsx`)
- **Tình trạng**: Cấu trúc tối giản chỉ 64 dòng code, giao diện sơ sài dạng MVP text-heavy.
- **Hạn chế**:
  - Chưa truyền tải được chiều sâu cảm xúc văn hóa Việt Nam (đặc biệt phong vị Nam Bộ, cúng giỗ Tiên Thường "ngày dưới", đạo hiếu cội nguồn).
  - Thiếu hẳn visual storytelling, không có demo phả hệ tương tác, thiếu các phân đoạn giải thích giá trị thực tế của gia phả số.
  - Animation ở mức cơ bản (`initial={{ opacity: 0 }}`), chưa có hệ thống nhịp điệu chuyển động (choreographed motion).

### 2. Trang Đăng Nhập & Đăng Ký (`Login.tsx`, `Register.tsx`)
- **Tình trạng**: Form căn giữa màn hình với 2 đốm tròn mờ đơn giản (`bg-primary/5 rounded-full blur-3xl animate-pulse`).
- **Hạn chế**:
  - Thiếu hoàn toàn nhận diện thương hiệu đặc trưng của GiaPhả.
  - Trên desktop, khung form lọt thỏm giữa không gian trống; trên mobile chưa có sự phân cấp nổi bật giữa trang trí và trường nhập liệu.
  - Cần nâng cấp thành bố cục 2 cột (Split Composition) trên desktop và tối ưu tập trung form trên mobile.

### 3. Định Tuyến & Điều Hướng (`App.tsx`, `Layout.tsx`)
- Tuyến đường chuẩn đã có: `/` (Home), `/login`, `/register`, `/discover`, `/join`, `/dashboard`, `/f/new`, `/f/:ftId/...`.
- `Layout.tsx` đóng vai trò shell bọc ngoài (Navbar header + Footer). Khi vào `/login` hay `/register`, màn hình vẫn đang nằm trong Layout chung, cần tách biệt khu vực Authentication Visual Canvas chuyên nghiệp.

### 4. Design Tokens & CSS Hiện Tại (`frontend/src/index.css`)
- Đã import Google Fonts: `Playfair Display` (Serif cổ điển), `Inter` (Sans-serif hiện đại), `Dancing Script` (Accent thư pháp).
- Đã có hệ màu HSL Tailwind (`--background`, `--foreground`, `--primary`, `--card`, `--muted`).
- Đã có một số mẫu họa tiết sóng nước Mekong và hoa sen mờ trong CSS body, cần được tinh giản, chuẩn hóa thành hệ thống token chuyên biệt cho từng trang.

### 5. Thư Viện & Dependencies Hiện Tại (`package.json`)
- **Đã cài đặt sẵn**:
  - `framer-motion`: `^12.42.2` (Rất mạnh mẽ, hiện đại, sẵn sàng cho motion design cấp độ cao).
  - `tailwindcss-animate`: `^1.0.7`.
  - `lucide-react`: `^0.263.0`.
  - `clsx`: `^2.0.0`, `tailwind-merge`: `^1.14.0`.
  - `react-hook-form`, `react-hot-toast`.
- **Kết luận**: **KHÔNG cần cài đặt thêm bất kỳ thư viện bên ngoài nào**. Tránh phình to bundle size.

---

## B. Revised Design Direction (Định Hướng Thiết Kế Chuẩn)

### 🌿 Tinh thần: Heritage Modernism (70% Modern SaaS + 30% Vietnamese Heritage)
- **70% Modern SaaS**: Trực quan, tối giản, khoảng trắng thoáng đãng, micro-interactions tinh tế, độ tương phản cao, thao tác nhanh, chuẩn Responsive và Accessibility (WCAG 2.1 AA).
- **30% Vietnamese Heritage**: Cảm hứng giấy dó ngà, gỗ trầm từ đường, ánh mai vàng phương Nam, nét son đỏ chu sa của câu đối gia phong, các đường nối phả hệ tượng trưng cho dòng chảy huyết thống.

### 🚫 Những gì TUYỆT ĐỐI KHÔNG làm:
- Không biến thành website đền chùa, cúng bái mê tín, phong thủy tử vi.
- Không biến thành giao diện phim cổ trang, kiếm hiệp, hoàng cung rực rỡ vàng son sến sẩm.
- Không biến thành website đám cưới (wedding), không dùng hoa lá hoạt họa màu mè.
- Không biến thành crypto, web3, AI cyberpunk với đèn neon chói lóa.
- Không biến thành giao diện phả hệ cũ kỹ, chữ nhỏ li ti thời 2005.

### 🎨 Bảng Màu Chuẩn (Harmonious Cultural Palette Tokens)
| Token Name | Light Mode Value | Dark Mode Value | Ý nghĩa văn hóa & Trải nghiệm |
| :--- | :--- | :--- | :--- |
| `--heritage-gold` | `#D97706` (Amber 600) | `#F59E0B` (Amber 500) | Ánh mai vàng phương Nam, sự ấm áp của gia đình |
| `--heritage-red` | `#DC2626` (Red 600) | `#EF4444` (Red 500) | Sắc son câu đối đỏ, dấu mộc gia phả, lễ tiết truyền thống |
| `--heritage-green` | `#059669` (Emerald 600) | `#10B981` (Emerald 500) | Cây cội râm mát, sự trường tồn tươi tốt qua muôn đời |
| `--heritage-paper` | `#FDFBF7` (Ivory Cream) | `#18181B` (Zinc 900) | Nền giấy dó dịu mắt, gợi cảm giác trang sử thiêng liêng |
| `--heritage-card` | `rgba(255, 255, 255, 0.85)` | `rgba(24, 24, 27, 0.8)` | Kính mờ bán trong suốt (Frosted Glass) hiện đại |
| `--heritage-border` | `rgba(217, 119, 6, 0.18)` | `rgba(245, 158, 11, 0.22)` | Viền hoàng kim tinh xảo, thanh mảnh |

---

## C. Motion Design System (Hệ Thống Chuyển Động Chuyên Nghiệp)

### 1. Phân Cấp Chuyển Động (Hierarchical Motion Levels)

```text
Level 1: Micro Interactions (120ms - 200ms)  --> Button hover, card hover, icon glow
Level 2: Component Entrance (300ms - 500ms)  --> Modal open, card fade-in, form mount
Level 3: Section Reveal (500ms - 800ms)      --> Scroll stagger: Title -> Subtitle -> Cards
Level 4: Ambient Background (20s - 35s)      --> Slow subtle gradient shift, particle drift
```

### 2. Motion Design Tokens trong CSS
```css
:root {
  --motion-fast: 150ms cubic-bezier(0.16, 1, 0.3, 1);
  --motion-normal: 300ms cubic-bezier(0.16, 1, 0.3, 1);
  --motion-slow: 600ms cubic-bezier(0.16, 1, 0.3, 1);
  --motion-ambient: 25s ease-in-out infinite alternate;
  
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-emphasized: cubic-bezier(0.05, 0.7, 0.1, 1);
}
```

### 3. Quy Tắc Motion & Performance
- **Chỉ animate GPU-friendly properties**: `transform` (`translate3d`, `scale`) và `opacity`. Tuyệt đối không animate `width`, `height`, `top`, `left`, `margin`, `padding` trong vòng lặp.
- **Không loop foreground elements**: Sau khi hero text và demo tree xuất hiện xong, chuyển về trạng thái tĩnh hoàn toàn. Chỉ có ambient background chuyển động cực chậm.
- **Hỗ trợ Accessibility `prefers-reduced-motion`**:
  ```css
  @media (prefers-reduced-motion: reduce) {
    *, ::before, ::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
  ```

---

## D. Home Background Strategy (Kiến Trúc Nền Trang Chủ)

Home page sử dụng hệ thống nền đa lớp tinh tế hoàn toàn bằng **CSS Gradients + SVG vector thuần**:

1. **Lớp 1 (Base Canvas)**:
   - Light Mode: Màu giấy dó ấm (`#FDFBF7`) điểm xuyết gradient chuyển dịch nhẹ giữa sắc hổ phách nhạt (`#FEF3C7` 4%) và ngọc bích nhạt (`#ECFDF5` 3%).
   - Dark Mode: Màu gỗ mun than đá (`#121214`) kết hợp gradient xanh rêu sâu thẳm (`#064E3B` 5%) và vàng đồng tối (`#78350F` 4%).
2. **Lớp 2 (Subtle SVG Heritage Line-Art)**:
   - Một đường nét SVG thanh mảnh mô phỏng cội rễ cây đại thụ cách điệu mềm mại, chạy chìm dưới nền trang, opacity cực thấp (3% trên Light, 5% trên Dark).
3. **Lớp 3 (Section Transitions)**:
   - Phân chia các khối nội dung bằng đường viền phân tách mạ vàng mờ (`border-t border-amber-500/15`) kết hợp dải gradient ngăn cách mềm, không gây cảm giác đứt gãy.

---

## E. Login / Register Background Strategy ("Digital Heritage / Cội Nguồn Số")

Trang Đăng nhập & Đăng ký sở hữu một bản sắc thị giác riêng biệt, trang trọng và truyền cảm hứng:

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                          DESKTOP COMPOSITION (50 / 50)                      │
│                                                                             │
│         VISUAL HERITAGE CANVAS (50%)          AUTHENTICATION CARD (50%)     │
│   ┌─────────────────────────────────────┐   ┌─────────────────────────────┐ │
│   │  [Logo Gia Phả]                     │   │                             │ │
│   │  "Cội nguồn vẹn nguyên,             │   │       ĐĂNG NHẬP / KÝ        │ │
│   │   truyền đời con cháu"              │   │                             │ │
│   │                                     │   │   [ Email Input ]           │ │
│   │          (○) Thủy Tổ                │   │   [ Mật Khẩu Input ]        │ │
│   │           │                         │   │                             │ │
│   │     ┌─────┴─────┐                   │   │   [ Nút Đăng Nhập ]         │ │
│   │    (○)         (○) Thế Hệ 2         │   │                             │ │
│   │     │           │                   │   │   Quên mật khẩu?            │ │
│   │   ┌─┴─┐       ┌─┴─┐                 │   │   Chưa có tài khoản?        │ │
│   │  (○) (○)     (○) (○) Thế Hệ 3       │   │                             │ │
│   │                                     │   │                             │ │
│   │  ✦ Điểm sáng phả hệ kết nối mềm     │   │                             │ │
│   └─────────────────────────────────────┘   └─────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 4 Lớp Visual Nền Auth Độc Quyền (100% Code CSS/SVG Đóng Gói Trong Component Tái Sử Dụng `AuthVisualCanvas.tsx`):
> **Nguyên tắc kiến trúc**: Tách rời toàn bộ đồ họa nền vào component độc lập [`AuthVisualCanvas.tsx`](file:///d:/Du_An/GiaPha/giapha/frontend/src/components/auth/AuthVisualCanvas.tsx), tuyệt đối KHÔNG nhúng trực tiếp hàng trăm dòng mã SVG vào [`Login.tsx`](file:///d:/Du_An/GiaPha/giapha/frontend/src/pages/Login.tsx) hay [`Register.tsx`](file:///d:/Du_An/GiaPha/giapha/frontend/src/pages/Register.tsx).

- **Layer 1 (Base Tint)**:
  - Light Mode: Nền ngà ấm áp với ánh sáng tỏa dịu ở tâm điểm (`radial-gradient(circle at 30% 50%, #FFFBEB 0%, #FDFBF7 100%)`).
  - Dark Mode: Nền than mun ấm (`radial-gradient(circle at 30% 50%, #1A1A1E 0%, #111113 100%)`).
- **Layer 2 (Decorative Genealogy Network SVG - Tinh Chỉnh Độ Mờ 3% – 12%)**:
  - Mạng lưới phả hệ trừu tượng gồm các điểm tròn (node) và đường nối thanh mảnh (relationship paths).
  - Độ mờ (opacity) được khống chế nghiêm ngặt trong khoảng **3% – 12%** (Light: 4% – 8%, Dark: 6% – 12%) để đường nét chìm sâu dưới nền, hoàn toàn không tranh chấp thị giác với form.
  - Sử dụng SVG `stroke-dasharray` với hiệu ứng vẽ đường nét cực chậm (`stroke-dashoffset` 20s-25s).
  - Các node thế hệ phát ra vầng hào quang nhẹ (subtle pulse glow 12s, độ biến thiên opacity 0.05 $\rightarrow$ 0.12).
- **Layer 3 (Subtle Heritage Motif Texture)**:
  - Họa tiết hoa văn vân mây / kỷ hà hình học Đại Việt tối giản dạng vector SVG lặp mờ siêu nhẹ (opacity **2% – 4%**), gợi cảm giác trang giấy cổ thư thanh nhã mà không làm rối mắt.
- **Layer 4 (Ambient Golden Particles)**:
  - 4-6 đốm sáng nhỏ (particles) lơ lửng rất chậm bằng CSS keyframe animation (`translateY` $\pm 15\text{px}$ chu kỳ 18s-25s, opacity 0.08 – 0.15).
- **Mobile Composition & Graceful Degradation (Xuống Cấp Mềm)**:
  - Trên màn hình dưới 768px: Phần visual đồ họa tự động thu gọn thành header tinh tế ở đỉnh trang hoặc làm nền mờ nhẹ sau lưng card, **tập trung 100% diện tích màn hình cho Form đăng nhập/đăng ký**.
  - Tự động tắt/giảm các hiệu ứng nặng (`backdrop-filter`, `blur`, animations) trên thiết bị di động hoặc khi phát hiện hiệu năng giảm để đảm bảo phản hồi tức thì khi mở bàn phím ảo.

---

## F. Cấu Trúc Thành Phần Trang Chủ Mới (Component Architecture)

```text
frontend/src/
├── components/
│   ├── auth/
│   │   ├── AuthVisualCanvas.tsx      <-- Nền phả hệ Digital Heritage vector cho Login & Register
│   │   └── AuthSplitLayout.tsx       <-- Bố cục responsive 2 cột desktop / 1 cột mobile
│   └── home/
│       ├── HeroSection.tsx           <-- Khúc ca khởi nguồn, CTA kép, badge bảo chứng
│       ├── InteractiveTreeDemo.tsx   <-- Cây phả hệ demo 4 đời sống động, có thể click tương tác
│       ├── FourPillarsSection.tsx    <-- 4 trụ cột: Giỗ Ngày Dưới, Đa thế hệ, Link Zalo, Bảo mật
│       ├── ComparisonSection.tsx     <-- So sánh: Sổ giấy thất lạc vs. Gia phả số vĩnh cửu
│       ├── CulturalStorySection.tsx  <-- Chuyện xưa tích cũ, dòng chảy cột mốc tiền nhân
│       ├── ProverbBanner.tsx         <-- Câu đối mạ vàng hoành phi: "Tổ tông công đức..."
│       ├── HeritageCta.tsx           <-- Lời kêu gọi dạng Chiếu Thư Hoàng Kim
│       └── HomeFooter.tsx            <-- Chân trang ấm áp, liên kết tra cứu, đạo hiếu gia phong
└── pages/
    ├── Home.tsx                      <-- Trang chủ hợp nhất 7 phân đoạn
    ├── Login.tsx                     <-- Sử dụng AuthSplitLayout & AuthVisualCanvas
    └── Register.tsx                  <-- Sử dụng AuthSplitLayout & AuthVisualCanvas
```

---

## G. Kế Hoạch Triển Khai Chi Tiết: Các Giai Đoạn G1 → G8

### 📌 G1 — Design System & Visual Foundation
- Cập nhật `frontend/src/index.css`:
  - Khai báo các biến CSS token: `--heritage-gold`, `--heritage-red`, `--heritage-green`, `--heritage-paper`.
  - Khai báo motion tokens: `--motion-fast`, `--motion-normal`, `--motion-slow`, `--ease-emphasized`.
  - Thiết lập utility classes: `.glass-heritage`, `.golden-glow`, `.paper-texture`, `.text-heritage-gold`.
  - Cấu hình chuẩn `@media (prefers-reduced-motion: reduce)`.
- **Tiêu chí nghiệm thu G1**: Toàn bộ class tiện ích hoạt động trơn tru trong cả Light Mode và Dark Mode.

### 📌 G2 — Home Structure & Hero Section with Motion
- Xây dựng `HeroSection.tsx`:
  - Tiêu đề: *"Cây có cội mới nở cành xanh ngọn — Nước có nguồn mới chảy xiết thành sông"*.
  - Motion: Entry stagger nhịp nhàng (Title $\rightarrow$ Subtitle $\rightarrow$ CTA buttons).
  - Nút CTA chuyển đổi ngữ cảnh thông minh:
    - Nếu đã đăng nhập (`isAuthenticated`): nút chính dẫn vào `/dashboard` ("Vào cây gia phả của bạn").
    - Nếu chưa đăng nhập: nút chính dẫn vào `/register` ("Khởi tạo gia phả dòng họ"), nút phụ dẫn vào `/join` ("Tham gia bằng link nhóm / mã mời").
- **Tiêu chí nghiệm thu G2**: Hero section hiển thị sang trọng, chữ sắc nét, motion êm dịu, không giật lag.

### 📌 G3 — Interactive Genealogy Demo Component
- Xây dựng `InteractiveTreeDemo.tsx`:
  - Trực quan hóa một nhánh gia phả mẫu 4 thế hệ: Cụ Tổ $\rightarrow$ Trưởng Phái $\rightarrow$ Con Cháu.
  - Hiệu ứng Line-drawing: đường nhánh gia tộc xuất hiện tuần tự khi cuộn tới màn hình.
  - Thẻ nhân vật mẫu có đầy đủ: Họ tên, đời thứ mấy, ngày sinh, ngày mất, ngày giỗ âm lịch, ngày cúng giỗ Miền Nam ("Ngày dưới"), huy hiệu liên kết tài khoản.
  - Khi click vào nhân vật: mở Drawer/Card nhỏ hiển thị thông tin mẫu sống động.
  - **Không dùng canvas cồng kềnh**: sử dụng SVG + HTML thuần, thân thiện với cảm ứng cuộn trang trên điện thoại.
- **Tiêu chí nghiệm thu G3**: Khách xem thử có thể bấm vào nhân vật để trải nghiệm cảm giác xem phả hệ thực tế.

### 📌 G4 — Feature Pillars, Comparison & Cultural Storytelling
- Xây dựng:
  - `FourPillarsSection.tsx`: 4 giá trị đột phá (Lịch giỗ ngày dưới Miền Nam, Thứ bậc đa thế hệ, Link nhóm Zalo 1-click, Bảo mật gia phong).
  - `ComparisonSection.tsx`: Bảng đối chiếu Sổ gia phả giấy vs. Gia phả số.
  - `CulturalStorySection.tsx`: Dòng chảy ký ức & Cột mốc lịch sử tiền nhân.
  - `ProverbBanner.tsx`: Hoành phi câu đối *"Tổ tông công đức thiên niên thịnh — Tử hiếu tôn hiền vạn đại vinh"*.
  - `HeritageCta.tsx`: Chiếu thư hoàng kim kêu gọi gìn giữ di sản.
  - `HomeFooter.tsx`: Chân trang trang trọng, thông tin kết nối và đạo hiếu gia đình.
- **Tiêu chí nghiệm thu G4**: Câu từ truyền cảm hứng, layout cân đối, chuyển động hover êm nhẹ (`translateY(-4px)`).

### 📌 G5 — Authentication Visual System (Login & Register Revamp)
- Xây dựng `AuthVisualCanvas.tsx` và `AuthSplitLayout.tsx`:
  - 100% SVG line-art mạng lưới phả hệ trừu tượng, hào quang nhẹ, chuyển động ambient 25s cực chậm.
  - Tái cấu trúc `Login.tsx` và `Register.tsx` sang bố cục Split Composition trên Desktop.
  - Tối ưu hóa giao diện Mobile: ưu tiên tuyệt đối form nhập liệu, bàn phím ảo không che khuất nút Đăng nhập / Đăng ký.
  - Giữ nguyên toàn bộ logic validation (`react-hook-form`, `zod`), auth API endpoint và Zustand store (`authStore.ts`).
- **Tiêu chí nghiệm thu G5**: Trang đăng nhập và đăng ký toát lên vẻ đẹp nhận diện thương hiệu cao cấp, dễ sử dụng.

### 📌 G6 — Navigation, SEO & Accessibility
- Nâng cấp Navbar Header tại `Layout.tsx`:
  - Logo Cây Cổ Thụ cách điệu kèm nhãn *"Gia Phả Dòng Họ — Vẹn nguyên cội nguồn, trường tồn ngàn năm"*.
- Cấu hình Meta Tags & SEO cho trang chủ (Title, Description, OpenGraph).
- Rà soát Keyboard Navigation (Tab, Enter, Escape) và ARIA attributes cho mọi nút bấm, link và dialog.
- **Tiêu chí nghiệm thu G6**: Điểm accessibility đạt chuẩn, điều hướng mượt mà bằng bàn phím.

### 📌 G7 — Responsive, Performance & Motion Audit
- Audit hiển thị và thao tác trên 4 độ phân giải tiêu chuẩn:
  - **Mobile**: `390 × 844` (iPhone 12/13/14/15).
  - **Tablet**: `768 × 1024` (iPad Portrait).
  - **Desktop chuẩn**: `1280 × 800` (MacBook / Laptop 13-14").
  - **Desktop lớn**: `1440 × 900` / `1920 × 1080` (Màn hình rộng).
- Kiểm tra và profiling hiệu năng: đo lường qua Chrome DevTools Performance / Lighthouse, chủ động rà soát frame drops, tối ưu và tinh giản transitions nếu phát hiện giật khung hình (thay vì tuyên bố 60fps khi chưa có profiling thực tế).
- **Tiêu chí nghiệm thu G7**: Không xuất hiện thanh cuộn ngang ngoài ý muốn (horizontal scrollbar), layout co giãn hoàn hảo, thao tác cuộn mượt và không bị nghẽn CPU/GPU.

### 📌 G8 — Final Verification & Regression Testing
- Kiểm tra compile TypeScript và Vite build:
  ```powershell
  npm run build
  ```
- Chạy toàn bộ 6 bộ test audit bảo đảm không phát sinh bất kỳ regression nào:
  - `phase-f-audit.ts` (21/21 tests)
  - `person-position-claim-audit.ts` (41/41 tests)
  - `member-profile-audit.ts` (8/8 tests)
  - `content-milestones-audit.ts` (9/9 tests)
  - `phase-b-audit.ts` (5/5 tests)
  - `security-audit.ts` (7/7 tests)
- Cập nhật nhật ký kỹ thuật tại `logs/CHANGELOG.md` và `walkthrough.md`.

---

## H. Danh Sách Files Dự Kiến Thay Đổi

| Trạng thái | Đường dẫn File | Mục đích & Trách nhiệm |
| :--- | :--- | :--- |
| **[MODIFY]** | [`frontend/src/index.css`](file:///d:/Du_An/GiaPha/giapha/frontend/src/index.css) | Khai báo motion tokens, heritage color tokens, utility classes, reduced-motion |
| **[MODIFY]** | [`frontend/src/components/Layout.tsx`](file:///d:/Du_An/GiaPha/giapha/frontend/src/components/Layout.tsx) | Nâng cấp logo & slogan Navbar, tinh chỉnh ambient background bao bọc |
| **[MODIFY]** | [`frontend/src/pages/Home.tsx`](file:///d:/Du_An/GiaPha/giapha/frontend/src/pages/Home.tsx) | Trang chủ mới hoàn chỉnh tích hợp 7 phân đoạn |
| **[MODIFY]** | [`frontend/src/pages/Login.tsx`](file:///d:/Du_An/GiaPha/giapha/frontend/src/pages/Login.tsx) | Tích hợp layout Digital Heritage 2 cột và visual background chuyên nghiệp |
| **[MODIFY]** | [`frontend/src/pages/Register.tsx`](file:///d:/Du_An/GiaPha/giapha/frontend/src/pages/Register.tsx) | Tích hợp layout Digital Heritage 2 cột và visual background chuyên nghiệp |
| **[NEW]** | `frontend/src/components/auth/AuthVisualCanvas.tsx` | Nền phả hệ Digital Heritage vector thuần (SVG + CSS ambient motion) |
| **[NEW]** | `frontend/src/components/auth/AuthSplitLayout.tsx` | Khung layout 2 cột desktop / 1 cột mobile cho màn hình xác thực |
| **[NEW]** | `frontend/src/components/home/HeroSection.tsx` | Phân đoạn Hero với nhịp điệu motion và CTA kép |
| **[NEW]** | `frontend/src/components/home/InteractiveTreeDemo.tsx` | Khung vẽ demo cây gia phả tương tác 4 đời |
| **[NEW]** | `frontend/src/components/home/FourPillarsSection.tsx` | 4 trụ cột giá trị: Lịch giỗ ngày dưới, Đa thế hệ, Link Zalo, Bảo mật |
| **[NEW]** | `frontend/src/components/home/ComparisonSection.tsx` | Bảng so sánh Sổ giấy truyền thống vs. Gia phả số |
| **[NEW]** | `frontend/src/components/home/CulturalStorySection.tsx` | Dòng chảy ký ức tiền nhân & Cột mốc lịch sử |
| **[NEW]** | `frontend/src/components/home/ProverbBanner.tsx` | Hoành phi câu đối tôn vinh công đức tổ tiên |
| **[NEW]** | `frontend/src/components/home/HeritageCta.tsx` | Chiếu thư hoàng kim kêu gọi gìn giữ cội nguồn |
| **[NEW]** | `frontend/src/components/home/HomeFooter.tsx` | Chân trang văn hóa gia tộc Việt Nam |

---

## I. Dependencies Cần Thêm / Bỏ

- **Thêm mới**: **0 gói**.
- **Loại bỏ**: **0 gói**.
- **Tận dụng tối đa**: `framer-motion` (v12), `lucide-react`, `tailwindcss-animate`, `clsx`, `tailwind-merge` đã có sẵn trong dự án.

---

## J. Performance & Accessibility Strategy (Chiến Lược Hiệu Năng & Khả Năng Tiếp Cận)

1. **Hiệu Năng & Tránh Layout Thrashing**:
   - Sử dụng `will-change: transform, opacity` cho các phần tử chuyển động.
   - Không sử dụng scroll listener thủ công; tận dụng CSS transitions và Framer Motion viewport triggers (`viewport={{ once: true }}`) để animation chỉ kích hoạt một lần khi vào tầm nhìn.
   - Thực hiện profiling qua Chrome DevTools Performance / Lighthouse để đo giật khung hình; chủ động tối ưu và tinh giản transitions/layers nếu phát hiện frame drops (không võ đoán 60fps khi chưa đo đạc).
2. **Cơ Chế Xuống Cấp Mềm (Graceful Degradation cho Mobile & Low-end Devices)**:
   - `backdrop-filter` + nhiều lớp blur + SVG animations có thể gây nặng tải trên thiết bị di động hoặc máy cấu hình thấp.
   - **Quy tắc thích ứng**: Nếu hệ thống kích hoạt `prefers-reduced-motion`, thiết bị màn hình nhỏ (<768px), hoặc đo lường thấy hiệu năng suy giảm, hệ thống sẽ:
     - Tự động tắt/giảm các hiệu ứng trang trí (`backdrop-filter`, `blur`, floating particles, SVG stroke-drawing).
     - Thay thế bằng thẻ nền solid màu ngà hoặc than mun (`rgba(...)`) sạch sẽ, viền mỏng tinh xảo, giữ nguyên độ tương phản cao và độ mượt khi gõ phím.
   - SVG vector được tối ưu dưới 100 paths, kích thước mã nguồn nhẹ dưới 10KB.
3. **Đóng Gói Component Sạch Sẽ (Architecture Cleanliness)**:
   - Tách biệt toàn bộ đồ họa nền vào component SVG/CSS tái sử dụng [`AuthVisualCanvas.tsx`](file:///d:/Du_An/GiaPha/giapha/frontend/src/components/auth/AuthVisualCanvas.tsx). Tuyệt đối không viết trực tiếp hàng trăm dòng mã SVG rườm rà vào `Login.tsx` hay `Register.tsx`.
4. **Accessibility (WCAG 2.1 AA)**:
   - Tỷ lệ tương phản chữ trên nền (Contrast Ratio) luôn $\ge 4.5:1$ đối với body text và $\ge 3.0:1$ đối với heading.
   - Các trường input trong form Login/Register giữ nguyên label rõ ràng, `aria-invalid`, `aria-describedby` và focus rings màu hổ phách sắc nét.
   - Hỗ trợ toàn diện `@media (prefers-reduced-motion: reduce)`.

---

## K. Verification Checklist (Bảng Kiểm Tra Nghiệm Thu)

- [ ] Giao diện hiển thị đúng trên `390 × 844` (Mobile) không bị tràn ngang hoặc che khuất bàn phím, form nhập liệu là trọng tâm.
- [ ] Giao diện hiển thị đúng trên `768 × 1024` (Tablet) bố cục cân đối, chữ dễ đọc.
- [ ] Giao diện hiển thị đúng trên `1280 × 800` và `1440 × 900` (Desktop) với bố cục 2 cột sang trọng.
- [ ] Chuyển đổi mượt mà giữa Light Mode và Dark Mode, màu sắc hài hòa không bị lóa hoặc quá tối.
- [ ] Đo lường profiling hiệu năng qua DevTools: không phát hiện frame drops nghiêm trọng; nếu có, đã áp dụng graceful degradation.
- [ ] Kích hoạt giả lập `prefers-reduced-motion: reduce` trong Chrome DevTools: mọi chuyển động lặp tắt êm đẹp, nội dung hiển thị tĩnh đầy đủ.
- [ ] Nút CTA dẫn hướng chính xác:
  - User chưa đăng nhập: "Khởi tạo" $\rightarrow$ `/register`, "Nhập mã" $\rightarrow$ `/join`, "Khám phá" $\rightarrow$ `/discover`.
  - User đã đăng nhập: "Vào cây của bạn" $\rightarrow$ `/dashboard`.
- [ ] Form Login & Register hoạt động chính xác với backend hiện hữu (đăng nhập thành công, báo lỗi đúng khi sai mật khẩu).
- [ ] Mã nguồn sạch: `Login.tsx` và `Register.tsx` gọi `AuthVisualCanvas` thay vì nhúng SVG inline.
- [ ] `npm run build` thành công, không có lỗi TypeScript (`tsc --noEmit` mã thoát 0).
- [ ] Toàn bộ các suite kiểm thử backend chạy đạt 100% PASS.

---

## L. Risks & Trade-Offs (Đánh Giá Rủi Ro & Giải Pháp Dự Phòng)

1. **Rủi ro: Hiệu ứng blur + backdrop-filter làm chậm điện thoại hoặc máy yếu**.
   - *Giải pháp*: Quy định rõ cơ chế Adaptive Degradation — tự động tắt `backdrop-filter` và các hạt chuyển động, chuyển sang nền solid nhẹ `rgba(...)` viền mỏng để đảm bảo giao diện luôn mượt mà.
2. **Rủi ro: Background làm phân tâm người dùng khi đăng nhập**.
   - *Giải pháp*: Giữ opacity của decorative SVG/pattern trong ngưỡng tinh tế **3% – 12%**, form đăng nhập nằm trên thẻ Card riêng biệt với độ tương phản cao, tách bạch hoàn toàn với background.
3. **Rủi ro: Xung đột Dark Mode trong các phần tử SVG**.
   - *Giải pháp*: Sử dụng CSS variables (`currentColor` hoặc CSS custom properties) để stroke và fill của SVG tự động thích ứng hoàn hảo với theme đang chọn mà không cần re-render.
