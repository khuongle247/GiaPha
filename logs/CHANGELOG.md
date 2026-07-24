# 📋 Nhật Ký Thay Đổi (Change Log)

> **Quy tắc**: Mọi thay đổi trong dự án PHẢI được ghi lại vào file này.
> Mỗi lần thực hiện tác vụ, kiểm tra nếu chưa có mục cho lần thay đổi này thì THÊM MỚI.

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

## Template cho mục mới

```markdown
## [YYYY-MM-DD HH:mm] - [Loại thay đổi: feature/fix/refactor/docs/config]
### Thông tin
- **Người thực hiện**: AI / [Tên developer]
- **File thay đổi**: [danh sách file]
- **Mô tả**: [chi tiết thay đổi]
- **Lý do**: [tại sao thay đổi]