# 🤖 AI Rules & Development Guidelines

> Thư mục: `docs/rules/` — Chứa tất cả quy tắc phát triển.
> Có thể mở rộng thêm: `rule_frontend.md`, `rule_backend.md`, `rule_database.md`...

## 1. Nguyên Tắc Chung

### 1.1 Quy Tắc Bắt Buộc
- **Không thay đổi kiến trúc** khi chưa được phê duyệt
- **Không xóa file** khi chưa được phê duyệt
- **Luôn lập kế hoạch trước khi chỉnh sửa**: Trước khi thực hiện bất kỳ sửa đổi nào, bắt buộc phải viết Kế hoạch (Plan) chi tiết vào thư mục `docs/plans/`. Chỉ khi được người dùng phê duyệt Kế hoạch thì mới tiến hành viết code.
- **Luôn giải thích lý do** khi đề xuất thay đổi
- **Luôn review code** trước khi commit
- **Luôn ghi log** vào `logs/CHANGELOG.md` cho mọi thay đổi

### 1.2 Quy Tắc Clean Architecture
- UI không được truy cập trực tiếp database
- Bắt buộc dùng Repository pattern
- Dependency Inversion: module cấp cao không phụ thuộc module cấp thấp
- Tuân thủ SOLID principles

### 1.3 Coding Standards
- **TypeScript**: Strict mode bắt buộc
- **ESLint**: 0 warnings cho phép commit
- **Formatting**: Prettier tự động format khi save
- **Naming conventions**:
  - Classes: PascalCase
  - Functions/Variables: camelCase
  - Files: kebab-case cho components, camelCase cho services
  - Constants: UPPER_SNAKE_CASE
- **Comments**: Viết bằng tiếng Việt hoặc tiếng Anh, giải thích rõ ràng

## 2. Quy Trình Làm Việc

### 2.1 Git Workflow
1. **Pull** từ main trước khi làm việc
2. **Tạo branch**: `feature/[tên]`, `fix/[tên]`
3. **Commit message**: `[type]: [ngắn gọn]` (vd: `feat: add login page`)
4. **Push** và tạo Pull Request
5. **Review** và merge vào main

### 2.2 Change Log
Mọi thay đổi PHẢI ghi vào `logs/CHANGELOG.md`:
```markdown
## [YYYY-MM-DD HH:mm] - [Loại thay đổi]
### Thông tin
- **Người thực hiện**: AI / Developer
- **File thay đổi**: [danh sách]
- **Mô tả**: [chi tiết]
- **Lý do**: [tại sao]
```

### 2.3 Security Rules
- JWT token cho authentication
- Password hash bằng bcrypt
- Validation input ở cả client và server
- Rate limiting cho API
- Environment variables cho secrets

### 2.4 Testing Rules
- Unit test cho services
- E2E test cho API endpoints
- Coverage tối thiểu 80%
- Test data qua Prisma seed