# 🎨 Kế Hoạch Cải Thiện Giao Diện Gia Phả & Nền Web

> **Ngày:** 27/07/2026
> **Mục đích:** Đưa ra ý kiến phân tích và đề xuất cải tiến cho trang gia phả và nền web.

---

## 1. Hiện Trạng

### 1.1 Cây Gia Phả (FamilyTree.tsx)

- **Chế độ duy nhất:** Cây dọc (Vertical Tree) — dạng `file-explorer-like` với expand/collapse từng node.
- **Node:** Card hiển thị avatar, tên, năm sinh — có phân biệt màu xanh (nam) / hồng (nữ).
- **Tương tác:** Click vào node → modal popup xem chi tiết (tiểu sử, thế hệ, con cái).
- **Kết nối:** Chỉ có đường kẻ dọc + ngang nối cha mẹ → con cái.

**Ưu điểm:**
- Dễ hiểu, dễ sử dụng.
- Cấu trúc phân cấp rõ ràng.
- Tương thích di động tốt.

**Hạn chế:**
- ❌ Không thể hiện được **mối quan hệ hôn nhân** (vợ/chồng).
- ❌ Nhìn "khô" — thiếu cảm xúc, thiếu tính trực quan.
- ❌ Không thể xem toàn cảnh nhiều thế hệ cùng lúc.
- ❌ Không có zoom/pan/kéo thả.
- ❌ Không có animation chuyển cảnh.

### 1.2 Nền Web (index.css + Layout.tsx)

**Hiện tại:**
- **Desktop:** Mesh grid (`60px×60px`) + dots pattern (`20px×20px`), cả light và dark mode.
- **Ambient glows:** 3 vòng tròn mờ (xanh, hồng, vàng) ở Layout header — animation pulse chậm.
- **Màu sắc:** Theme sáng tối với primary xanh dương (river blue).

**Đánh giá:**
- ✅ Phong cách hiện đại, tối giản, "SaaS-like".
- ✅ Có ambient glow tạo chiều sâu.
- ⚠️ Pattern mesh grid + dots hơi generic — thiếu bản sắc văn hóa.
- ⚠️ Ambient glow chỉ hiện ở header, phần còn lại khá trống.
- ⚠️ Thiếu điểm nhấn chủ đề "miền Tây Nam Bộ" trong giao diện nền.

---

## 2. Đề Xuất

### 2.1 Hai Chế Độ Cho Trang Gia Phả

Giữ nguyên giao diện cây dọc hiện tại làm **chế độ cơ bản (Tree Mode)**. Thêm **chế độ trực quan (Visual Mode)** — người dùng bấm nút để chuyển đổi.

#### 🔹 Chế độ 1: Tree Mode (Giữ nguyên)
- Cây dọc expand/collapse như hiện tại.

#### 🔹 Chế độ 2: Visual Mode (Mới)
Sử dụng SVG + D3.js với radial tree layout.

**Tính năng:** Radial/Force Layout, Zoom+Pan, Animation, Legend, Click detail, Responsive.

**Công nghệ:** D3.js (`d3-hierarchy`, `d3-shape`, `d3-zoom`).

### 2.2 Cải Thiện Nền Web

Thay mesh grid bằng pattern sóng nước Mekong + hoa sen cách điệu. Thêm ambient glow 4 màu miền Tây.

---

## 3. Code Đã Thực Hiện

### 3.1 Nền Web — Sóng Nước Mekong + Hoa Sen (index.css)

**File:** `frontend/src/index.css`

```css
body {
  background-image: 
    /* 3 đường sóng nước Mekong */
    url("data:image/svg+xml,..."),
    /* Hoa sen cách điệu */
    url("data:image/svg+xml,..."),
    /* Chấm bi hiện đại */
    radial-gradient(...);
  background-size: 240px 48px, 400px 400px, 20px 20px;
}
```

**Đặc điểm:**
- 3 đường wave stroke-opacity 0.035→0.02→0.015 — tạo chiều sâu dòng chảy.
- 6 đóa sen stroke-opacity 0.025 — bản sắc văn hóa.
- Chấm bi opacity 0.02 — giữ tinh thần SaaS.
- Dark mode: đổi `#1e88e5` → `#60a5fa`.

### 3.2 Ambient Glow — 4 Màu Sắc Miền Tây (Layout.tsx)

```tsx
{/* Sông nước xanh */}   bg-blue-500/8  blur-[150px] pulse 8s
{/* Đồng ruộng xanh lá */} bg-emerald-500/6 blur-[140px] pulse 11s
{/* Lúa chín vàng */}     bg-amber-400/5 blur-[140px] pulse 14s
{/* Hoa sen hồng */}      bg-rose-400/4  blur-[120px] pulse 9s
```

### 3.3 Family Tree Visual Mode

**File mới:**
- `frontend/src/components/family-tree/ToggleViewButton.tsx` — Nút toggle (GitBranch ↔ Network icon)
- `frontend/src/components/family-tree/FamilyTreeCanvas.tsx` — D3.js radial tree

**Kỹ thuật (FamilyTreeCanvas):**
- `d3.tree()` layout radial (2π, radius 380px).
- `d3.zoom()` scale 0.2→4x, zoom transform center.
- `d3.linkRadial()` vẽ link cong.
- Node: circle r=7, màu theo giới tính + drop-shadow glow.
- Label tên + năm canh theo góc (text-anchor end/start).
- Animation fade-in link 600ms, node 500ms.
- Cleanup SVG khi unmount.

**File sửa:**
- `frontend/src/pages/FamilyTree.tsx` — thêm `isVisualMode` state, toggle button, render 1 trong 2 mode.

### 3.4 Hotfix (27/07/2026)

| Vấn đề | Nguyên nhân | Fix |
|--------|-------------|-----|
| Nền trắng | Layout dùng `bg-background` che body pattern | Xóa `bg-background` khỏi div Layout |
| D3.js không chạy | Zoom transform bị ghi đè, hierarchy sai | Viết lại dùng container ref + useEffect cleanup |

---

## 4. Phân Tích Rủi Ro

| Yếu tố | Visual Mode | Nền Web |
|--------|-------------|---------|
| Độ phức tạp | Cao (D3.js layout + interaction) | Thấp (CSS + SVG) |
| Thời gian | 5–8 ngày | 1–2 ngày |
| Hiệu năng | Cây >500 node cần optimize | Không ảnh hưởng |
| Bảo trì | Trung bình | Thấp |

---

*— Ghi chép từ quá trình phân tích codebase ngày 27/07/2026.*