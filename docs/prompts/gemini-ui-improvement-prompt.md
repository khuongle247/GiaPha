# 🏡 Gia Phả Dòng Họ - Full Project Description for UI Improvement

## 📋 Tổng Quan Dự Án

**Tên dự án:** Gia Phả Dòng Họ (Family Genealogy)
**Mô tả:** Hệ thống quản lý phả hệ hiện đại dành cho các dòng tộc miền Tây Nam Bộ Việt Nam. Giúp kết nối, lưu giữ và tôn vinh nguồn cội gia đình qua các thế hệ.
**Theme:** Miền Tây Nam Bộ - Sông nước, cây trái, đồng ruộng, lúa vàng, hoa sen, cây dừa
**Tech Stack:** React + TypeScript + Vite + Tailwind CSS + Framer Motion + React Query + React Router
**Backend:** NestJS + Prisma + PostgreSQL
**Auth:** JWT-based authentication với role SUPER_ADMIN, ADMIN, MEMBER

---

## 🗺️ Cấu Trúc Routing

| Route | Page | Mô tả |
|-------|------|-------|
| `/` | Home | Trang chủ - Dashboard tổng quan |
| `/login` | Login | Đăng nhập |
| `/register` | Register | Đăng ký tài khoản |
| `/family-tree` | FamilyTree | Cây gia phả trực quan |
| `/members` | Members | Danh sách thành viên |
| `/news` | News | Tin tức & thông báo |
| `/events` | Events | Sự kiện & lễ giỗ |

---

## 🎨 Theme & Màu Sắc Hiện Tại

- **Primary:** Xanh dương sông nước (blue-500/600)
- **Brand colors:** `brand-mai` (vàng hoa mai), `brand-river` (xanh sông)
- **Background:** Trắng/zinc cho light mode, zinc-950 cho dark mode
- **Hiệu ứng:** Ambient glow shapes (xanh dương, xanh lá, vàng amber, hồng rose) với animate-pulse
- **Font:** Serif cho headings (font-serif), sans-serif cho body
- **Glass panel:** Header dùng glass-panel với backdrop-blur
- **Cards:** premium-card class với border, shadow, hover effects
- **Buttons:** btn-modern-primary (gradient primary), btn-modern-secondary (outline)
- **Inputs:** input-modern class
- **Modals:** modal-overlay + modal-content với animate-scaleIn
- **Animations:** fadeInDown, fadeInUp, fadeIn, scaleIn, stagger children

---

## 📄 Mô Tả Chi Tiết Từng Trang

### 1. 🏠 Trang Chủ (Home.tsx)

**Layout:** Single page với nhiều section cuộn dọc, space-y-20

**Sections:**

#### a) Hero Section
- Background: gradient đen (zinc-950) với hiệu ứng bg-pattern-wave
- Badge: "Bảo Tồn Bản Sắc Dòng Tộc Việt" với icon ScrollText
- Heading lớn: "Kết Nối Nguồn Cội" + gradient text "Muôn Đời Sau"
- Subtitle: Mô tả nền tảng
- 2 CTA buttons: "Khám Phá Cây Gia Phả" (primary) + "Tham Gia Dòng Họ" (secondary)
- Animations: fade + scale staggered

#### b) Stats Section (overlapping hero)
- 4 cards grid (2x2 mobile, 4 desktop) với gradient icons:
  - 👥 Thành Viên (blue gradient) - total count
  - 🌿 Thế Hệ (emerald gradient) - max generation
  - 📅 Sự Kiện (rose gradient) - total events
  - ❤️ Chi Họ (amber gradient) - branches count
- Skeleton loading state khi đang fetch data
- API: GET /members, GET /events

#### c) Features Section
- Heading: "Hệ Thống Phân Hệ"
- 4 feature cards grid:
  1. 🌿 Cây Gia Phả (blue) - icon GitBranch
  2. 👥 Thành Viên (emerald) - icon Users
  3. 📰 Tin Tức (amber) - icon Newspaper
  4. 📅 Sự Kiện (rose) - icon Calendar
- Mỗi card có icon, title, description, hover effect "Chi tiết →"
- Dùng framer-motion whileInView

#### d) Timeline Section - Cột Mốc Lịch Sử
- Background: zinc-50/50 với border-y
- Timeline dạng alternating (trái-phải) trên desktop, left-aligned trên mobile
- Timeline line dọc ở giữa (desktop) / bên trái (mobile)
- Mỗi milestone card:
  - Năm + ngày dương lịch + âm lịch (màu rose)
  - Sự kiện text
  - Icon tùy chọn (Star, Heart, Users, Calendar)
  - Admin controls: Edit (blue) + Delete (red) buttons floating
- Admin button: "Thêm Cột Mốc" (Plus icon)
- Modal form (AnimatePresence):
  - LunarDatePicker component
  - Textarea mô tả sự kiện
  - Select icon (Star, Heart, Users, Calendar)
  - Cancel + Submit buttons
- API: GET/POST/PUT/DELETE /milestones
- Chỉ admin mới thấy nút thêm/sửa/xóa

#### e) CTA Section
- Dark rounded-3xl card với gradient blur
- Heading: "Cùng Nhau Vun Đắp Gia Phả Dòng Họ"
- 2 buttons: "Tham Gia Ngay" (white) + "Đăng Nhập" (outline)

---

### 2. 🌿 Cây Gia Phả (FamilyTree.tsx)

**Layout:** Max-w-7xl centered

**Features:**
- **Header:** Badge "Phả Hệ Dòng Họ" + title + description
- **Legend:** ♂ Nam (blue) + ♀ Nữ (rose) + "Bấm mũi tên để xem con cái"
- **Toggle View Button:** Chuyển giữa Vertical Tree mode và Visual (D3.js) mode
- **2 View Modes:**
  1. **Vertical Tree Mode (default):** Tree structure dạng nested list với connector lines (horizontal + vertical SVG lines)
     - Mỗi node card: Avatar (image hoặc gradient initials) + Họ tên + Năm sinh-mất
     - Gender-based colors: Male (blue), Female (rose), Other (purple)
     - Expand/collapse children với ChevronDown/ChevronRight
     - Hover: Info icon + scale effect
  2. **Visual Mode (D3.js):** Radial tree canvas với FamilyTreeCanvas component
     - Click member → onMemberClick callback

- **Member Detail Modal:**
  - Avatar lớn (image hoặc gradient initials)
  - Họ tên + Gender badge
  - Thế hệ (Users icon)
  - Ngày sinh (Calendar icon)
  - Ngày mất (Calendar icon, zinc color)
  - Tiểu sử (bio)
  - Danh sách con cái (children chips)
  - Close button (X)

- **Loading State:** Spinner với GitBranch icon
- **Empty State:** GitBranch icon + "Chưa có thông tin phả hệ"
- API: GET /members (client-side tree construction)

---

### 3. 👥 Thành Viên (Members.tsx)

**Layout:** Max-w-7xl centered

**Features:**
- **Header:** Title + member count + "Thêm Thành Viên" button (chỉ authenticated users)
- **Search Bar:** Input với Search icon + clear button (X)
- **Filter Tabs:** Tất cả | Nam | Nữ (toggle buttons)
- **Members Grid:** Responsive (1→2→3→4 columns)
  - Mỗi card: Avatar (image hoặc gradient initials) + Gender badge + Họ tên + Thế hệ badge + Năm sinh-mất
  - Hover: "Xem chi tiết" + ChevronRight
  - Click → mở detail modal
  - Framer-motion staggered entrance

- **Member Detail Modal:**
  - Admin actions: Edit (blue) + Delete (red) buttons
  - Avatar lớn
  - Họ tên + Gender badge
  - Thế hệ
  - Ngày sinh + Âm lịch (rose color)
  - Ngày mất + Âm lịch
  - Cha/Mẹ (nếu có)
  - Tiểu sử: Expandable (Xem chi tiết / Thu gọn), line-clamp-3 khi thu gọn

- **Add/Edit Form Modal:**
  - Avatar upload (Camera icon, drag & drop, preview, max 1MB, base64)
  - Họ & tên lót + Tên (2 columns)
  - Giới tính (select: Nam/Nữ/Khác)
  - Thế hệ / Đời thứ (number input)
  - Ngày sinh + Ngày mất (LunarDatePicker components)
  - Cha/Mẹ (select từ members list, exclude chính nó khi edit)
  - Tiểu sử (textarea)
  - Cancel + Submit buttons
  - Validation với react-hook-form

- **Loading State:** Skeleton cards grid
- **Empty State:** Users icon + "Không tìm thấy thành viên"
- API: GET/POST/PUT/DELETE /members

---

### 4. 📰 Tin Tức (News.tsx)

**Layout:** Max-w-7xl centered

**Features:**
- **Header:** Badge "Tin Tức Dòng Họ" + title + "Viết Tin Tức" button (chỉ admin)
- **News Grid:** Responsive (1→2→3 columns)
  - Mỗi card (premium-card, no padding):
    - **Cover Image:** Gradient header (zinc-900) với bg-pattern-wave, hoặc ảnh cover nếu có
    - **Date Badge:** Góc trái trên, card-style với ngày + tháng (Th1-Th12)
    - **Draft Badge:** "Nháp" (amber) cho bài chưa publish (chỉ admin thấy)
    - **Title:** line-clamp-2, hover chuyển màu primary
    - **Content preview:** line-clamp-3
    - **Footer:** Ngày tháng (Calendar icon) + "Đọc thêm →" (hover reveal)
    - Hover: scale ảnh cover + reveal "Đọc thêm"

- **News Detail Modal:**
  - Cover image header với gradient overlay + title + date
  - Admin controls: Edit (blue) + Publish (green, chỉ bài nháp) + Delete (red)
  - Content: whitespace-pre-line
  - Social buttons: ❤️ Thích + 🔗 Chia sẻ

- **Add/Edit Form Modal:**
  - Tiêu đề (input)
  - Nội dung (textarea, 6 rows)
  - Ảnh bìa (drag & drop upload, preview, X to remove)
  - Cancel + "Đăng Bài" / "Cập Nhật" buttons

- **Loading State:** Skeleton cards with image placeholder
- **Empty State:** Newspaper icon + "Chưa có tin tức"
- API: GET /news (admin: /news/admin/all), POST/PUT/DELETE /news, POST /news/:id/publish

---

### 5. 📅 Sự Kiện (Events.tsx)

**Layout:** Max-w-4xl centered

**Features:**
- **Header:** Badge "Lịch Sự Kiện Dòng Họ" + title "Sự Kiện & Lễ Giỗ" + "Thêm Sự Kiện" button (chỉ admin)
- **Timeline View:** Vertical timeline với line dọc bên trái
  - Mỗi event card:
    - **Timeline dot:** Icon theo loại sự kiện (Users=Họp mặt, Heart=Giỗ chạp, Sparkles=Lễ hội, Star=Khác)
    - **Type badge:** Màu sắc theo loại
    - **Title:** Hover chuyển primary
    - **Date:** Ngày + tháng + năm + Âm lịch (rose)
    - **Location:** MapPin icon (nếu có)
    - Hover: "Chi tiết →" reveal
  - Sorted by date ascending

- **Event Detail Modal:**
  - Icon lớn theo loại
  - Title + Type badge
  - Thời gian (full date + âm lịch)
  - Địa điểm (nếu có)
  - Mô tả
  - Admin controls: Edit + Delete

- **Add/Edit Form Modal:**
  - Tên sự kiện (input)
  - Phân loại (select: Họp mặt/Giỗ chạp/Lễ hội/Khác)
  - Nếu "Khác" → hiện input "Tên phân loại tự nhập" (animated expand)
  - Thời gian (LunarDatePicker)
  - Địa điểm (input)
  - Mô tả (textarea)
  - Cancel + "Thêm Mới" / "Cập Nhật" buttons

- **Loading State:** Skeleton list items
- **Empty State:** Calendar icon + "Chưa có sự kiện nào"
- API: GET/POST/PUT/DELETE /events

---

### 6. 🔐 Đăng Nhập (Login.tsx)

**Layout:** Centered card, min-h-[80vh]

**Features:**
- Background: Ambient blur shapes (primary + brand-mai)
- Logo: ScrollText icon + "Gia Phả Dòng Họ" + "Kết nối muôn đời"
- Card: "Chào Mừng Trở Lại" + subtitle
- Form:
  - Email input với Mail icon + validation (required, email pattern)
  - Password input với Lock icon + show/hide toggle (Eye/EyeOff) + validation (required, min 6)
  - Error messages với red dot indicator
  - Submit button: "Đăng Nhập" với LogIn icon, loading state spinner
- Footer: "Chưa có tài khoản? Đăng ký ngay" link
- API: POST /auth/login → lưu user + access_token vào authStore (zustand)

---

### 7. 📝 Đăng Ký (Register.tsx)

**Layout:** Centered card, min-h-[85vh]

**Features:**
- Background: Ambient blur shapes
- Logo: Giống Login
- Card: "Tham Gia Dòng Họ" + subtitle
- Form:
  - Họ + Tên (2 columns grid) với User icon + validation required
  - Email với Mail icon + validation
  - Mật khẩu với Lock icon + show/hide + validation (min 6)
  - Xác nhận mật khẩu + show/hide + validate match
  - Submit button: "Đăng Ký" với UserPlus icon, loading spinner
- Footer: "Đã có tài khoản? Đăng nhập ngay" link
- API: POST /auth/register → redirect to /login

---

### 8. 🧩 Layout (Layout.tsx) - Shared Components

**Header (sticky, glass-panel):**
- **Logo:** Palmtree icon + "Gia Phả Dòng Họ" + "Miền Tây Nam Bộ" (desktop) / "Gia Phả" (mobile)
- **Desktop Nav:** 5 items với active state indicator (underline dot):
  - 🏠 Trang Chủ (/)
  - 🌿 Gia Phả (/family-tree)
  - 👥 Thành Viên (/members)
  - 📰 Tin Tức (/news)
  - 📅 Sự Kiện (/events)
- **Auth Panel (desktop):**
  - ThemeToggle component
  - Nếu đã login: Role badge (S.Admin/Admin/Thành Viên) + Logout button (red hover)
  - Nếu chưa login: "Đăng Nhập" button (ẩn nếu đang ở login/register page)
- **Mobile:** Hamburger menu (Menu/X icon) + ThemeToggle
  - Dropdown nav với active state
  - Auth section: Role display + Logout (red) hoặc Login button

**Footer:**
- 3 columns grid:
  1. Brand: Logo + description về hệ thống
  2. Quick Links: Navigation links
  3. Cultural: "Bảo Tồn Bản Sắc" + emoji (🌴🌾⛵)
- Bottom bar: Copyright + "Created by Kyro" + quote "Nước chảy xuôi dòng, con cháu đồng tâm"

**Ambient Background:** 4 animated glow shapes (blue, emerald, amber, rose) với blur và animate-pulse

---

### 9. ⏳ Loading Component (Loading.tsx)

- Full screen centered
- Animated spinner ring + Palmtree icon
- "Gia Phả Dòng Họ" + "Đang tải dữ liệu, vui lòng đợi..."

---

## 🔧 Shared Components & Utilities

### LunarDatePicker
- Custom date picker hiển thị cả ngày Dương lịch và Âm lịch
- Dùng trong forms của Members, Events, Home (milestones)

### ThemeToggle
- Chuyển đổi light/dark mode

### ToggleViewButton
- Chuyển giữa Vertical Tree và Visual (D3.js) mode trong FamilyTree

### FamilyTreeCanvas
- D3.js radial tree visualization
- Props: tree data, onMemberClick callback

### API Service (services/api.ts)
- Axios instance với base URL
- Interceptor tự động gắn JWT token từ authStore

### Auth Store (services/authStore.ts)
- Zustand store
- State: user, token, isAuthenticated
- Actions: login, logout

### Lunar Utils (utils/lunar.ts)
- convertSolarToLunar: Chuyển ngày Dương → Âm lịch
- formatLunarDate: Format âm lịch thành string

---

## 👤 Phân Quyền (Role-based Access)

| Role | Quyền hạn |
|------|-----------|
| **SUPER_ADMIN** | Full quyền: CRUD members, events, news, milestones. Thấy tất cả admin controls |
| **ADMIN** | Giống SUPER_ADMIN nhưng không có 1 số quyền đặc biệt |
| **MEMBER** | Chỉ xem, không thấy nút thêm/sửa/xóa. Không thấy draft news |

---

## 🎯 Yêu Cầu Cải Thiện UI (Gemini)

Vui lòng thiết kế lại giao diện của toàn bộ dự án này với các yêu cầu sau:

### 1. Tổng Thể
- Giữ nguyên theme **Miền Tây Nam Bộ**: sông nước, cây trái, đồng ruộng, lúa vàng, hoa sen, cây dừa, nón lá, xuồng ba lá
- **NÂNG CẤP** từ giao diện hiện tại lên **đẳng cấp quốc tế** - nhìn như các SaaS hàng đầu thế giới (Notion, Linear, Stripe, Vercel, Apple)
- **KHÔNG LÀM THEO PHONG CÁCH "LÀNG QUÊ"** - vẫn giữ tinh thần văn hóa nhưng thể hiện bằng thiết kế hiện đại, tinh tế, cao cấp
- Sử dụng **màu sắc tinh tế**: xanh dương sông nước đậm chất nhiệt đới nhưng thanh lịch, kết hợp với các accent màu vàng cam (hoa mai), xanh lá (cây trái), hồng sen
- **Dark mode** phải đẹp không kém light mode
- **Responsive** hoàn hảo: mobile-first, tablet, desktop
- **Micro-interactions**: hover, click, transition mượt mà, có personality
- **Typography**: Sang trọng, kết hợp serif (cho headings truyền thống) và sans-serif hiện đại
- **Glassmorphism** tinh tế cho cards và panels
- **Gradient** sử dụng hợp lý, không lạm dụng

### 2. Từng Trang Cụ Thể

#### Trang Chủ
- Hero section **cinematic**: Có thể dùng video background hoặc animated gradient waves, hiệu ứng parallax
- Stats section: **Animated counters** (đếm số từ 0 lên), design dạng metric cards hiện đại
- Features section: **Interactive cards** có thể có 3D tilt effect hoặc hover state phức tạp hơn
- Timeline: **Horizontal timeline** trên desktop thay vì vertical, có thể scroll ngang
- CTA section: **Full-width** với hiệu ứng gradient mesh hoặc particle background

#### Cây Gia Phả
- **Tree visualization** cần được cải thiện đáng kể:
  - Vertical tree: Cards đẹp hơn, có thể kéo-thả để sắp xếp
  - Visual mode (D3.js): Cần zoom, pan, search, filter, highlight đường lineage
  - **Animation** khi expand/collapse: mượt mà, có hierarchy
  - **Mini-map** cho tree lớn
  - **Search & filter** members trong tree
- Modal detail: **Full-screen slide-over panel** (như Notion/Linear) thay vì modal trung tâm

#### Thành Viên
- **Grid layout** cần có thêm chế độ **List view** (table) với sortable columns
- **Advanced filters**: generation range, có/con, còn sống/đã mất
- **Bulk actions**: chọn nhiều member để xóa hàng loạt
- **Avatar upload**: Cần crop tool, preview tốt hơn
- Form modal: **Multi-step wizard** hoặc **slide-over panel**

#### Tin Tức
- **Masonry grid** thay vì uniform grid
- **Rich text editor** (tip tap/quill) thay vì textarea đơn thuần
- **Categories/Tags** cho bài viết
- **Reading time** estimate
- **Share buttons** thực sự (copy link, social media)
- **Comments** hoặc reactions

#### Sự Kiện
- **Calendar view** (month/week) bên cạnh timeline view
- **Upcoming events** section riêng với countdown timer
- **Recurring events** (hàng năm: giỗ, họp họ)
- **Google Calendar / iCal export**
- **Map integration** cho địa điểm (Google Maps embed)

#### Login / Register
- **Social login** (Google, Facebook) nếu có thể
- **Password strength indicator**
- **Remember me** checkbox
- **Forgot password** flow
- **Beautiful illustration** hoặc animated graphic bên cạnh form (desktop)

### 3. Components Cần Nâng Cấp

- **Layout/Header**: Sticky header với **scroll-aware behavior** (ẩn khi scroll xuống, hiện khi scroll lên)
- **Footer**: **Multi-column** với newsletter signup, social links
- **Modals**: Chuyển sang **slide-over panels** (drawer từ phải) cho detail views
- **Loading**: **Skeleton screens** chi tiết hơn, có shimmer animation
- **Empty states**: **Illustration + CTA** thay vì icon đơn thuần
- **Buttons**: **Micro-interactions** (ripple effect, loading state đẹp hơn)
- **Cards**: **Neumorphism** nhẹ hoặc **glassmorphism**

### 4. Kỹ Thuật

- **Performance**: Code splitting, lazy loading images, virtual scrolling cho lists lớn
- **Accessibility**: ARIA labels, keyboard navigation, focus management
- **Animations**: Framer Motion với **layout animations**, **spring physics**, **stagger children**
- **CSS**: Tận dụng Tailwind CSS, có thể thêm custom CSS cho các hiệu ứng đặc biệt
- **Responsive**: Test kỹ trên mọi kích thước màn hình

### 5. Design Tokens (Gợi ý)

```css
--color-primary: #0A84FF (xanh dương sông nước)
--color-brand-mai: #FF9F0A (vàng hoa mai)
--color-brand-river: #30D158 (xanh lá cây)
--color-brand-lotus: #FF375F (hồng sen)
--color-surface: rgba(255,255,255,0.8)
--color-surface-dark: rgba(0,0,0,0.8)
--font-heading: 'Playfair Display', serif
--font-body: 'Inter', sans-serif
```

---

## 📁 File Structure Hiện Tại

```
frontend/src/
├── App.tsx                    # Routes config
├── main.tsx                   # Entry point
├── index.css                  # Global styles + Tailwind
├── components/
│   ├── Layout.tsx             # Header + Footer + Nav
│   ├── Loading.tsx            # Loading screen
│   ├── LunarDatePicker.tsx    # Date picker with lunar calendar
│   ├── ThemeToggle.tsx        # Dark/Light toggle
│   └── family-tree/
│       ├── FamilyTreeCanvas.tsx  # D3.js radial tree
│       └── ToggleViewButton.tsx  # View mode toggle
├── pages/
│   ├── Home.tsx               # Dashboard
│   ├── FamilyTree.tsx         # Family tree
│   ├── Members.tsx            # Member management
│   ├── News.tsx               # News/Blog
│   ├── Events.tsx             # Events calendar
│   ├── Login.tsx              # Login
│   └── Register.tsx           # Register
├── services/
│   ├── api.ts                 # Axios instance
│   └── authStore.ts           # Zustand auth store
└── utils/
    ├── cn.ts                  # Classname utility
    └── lunar.ts               # Lunar calendar conversion
```

---

## 🎯 Mục Tiêu Cuối Cùng

Biến dự án Gia Phả Dòng Họ từ một ứng dụng web thông thường thành một **SaaS đẳng cấp thế giới** với:

1. **UI/UX** ngang hàng với các sản phẩm như Notion, Linear, Stripe
2. **Bản sắc văn hóa Việt Nam** được thể hiện tinh tế, không lòe loẹt
3. **Trải nghiệm người dùng** mượt mà, trực quan, đầy cảm xúc
4. **Tính chuyên nghiệp** cao, phù hợp để giới thiệu với đối tác quốc tế
5. **Responsive** hoàn hảo trên mọi thiết bị

**KHÔNG** làm theo phong cách "làng quê Việt Nam" rẻ tiền. Hãy làm theo phong cách **"Luxury Vietnamese Heritage"** - sang trọng, tinh tế, đẳng cấp.