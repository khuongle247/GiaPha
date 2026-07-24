# 🏗️ Kiến Trúc Hệ Thống

> Thư mục: `docs/architecture/` — Chứa tất cả tài liệu kiến trúc.
> Có thể mở rộng thêm: `architecture-backend.md`, `architecture-frontend.md`, `architecture-database.md`, `architecture-deployment.md`...

## Tổng Quan
Fullstack với Clean Architecture, tách biệt frontend và backend qua REST API.

## Kiến Trúc Tổng Thể

```
┌─────────────────────────────────────┐
│         Frontend (React)            │
│  Pages → Components → Services     │
│         ↕ Zustand Store            │
└──────────────┬──────────────────────┘
               │ HTTP (REST API)
┌──────────────┴──────────────────────┐
│         Backend (NestJS)            │
│  Controllers → Services → Prisma   │
└──────────────┬──────────────────────┘
               │
        ┌──────┴──────┐
        │  PostgreSQL │
        └─────────────┘
```

## Backend

### Module Structure
```
backend/src/
├── main.ts
├── app.module.ts
├── prisma/
│   ├── prisma.module.ts
│   └── prisma.service.ts
├── common/
│   └── decorators/
└── modules/
    ├── auth/          # JWT Authentication
    ├── users/         # User management
    ├── members/       # Family members CRUD
    ├── family-tree/   # Tree logic
    ├── news/          # News CRUD
    └── events/        # Events CRUD
```

### Data Flow
1. Request → Controller (validate DTO)
2. Controller → Service (business logic)
3. Service → Prisma Service (data access)
4. Prisma Service → PostgreSQL
5. Response ← DTO (transform)

## Frontend

### Component Tree
```
frontend/src/
├── main.tsx
├── App.tsx (Router)
├── index.css (Tailwind)
├── components/
│   ├── Layout.tsx
│   └── Loading.tsx
└── pages/
    ├── Home.tsx
    ├── Login.tsx
    ├── Register.tsx
    ├── Members.tsx
    ├── FamilyTree.tsx
    ├── News.tsx
    └── Events.tsx
```

### State Management
- **Zustand**: Global state (auth, user)
- **TanStack Query**: Server state (API cache)
- **React Router v6**: Navigation

## Database

### Entity Relationships
```
User (1) ──── (1) Member
Member (1) ──── (*) Member (parent-child)
User (1) ──── (*) News
User (1) ──── (*) Event
```

### Key Tables
| Table | Mô tả | Quan hệ |
|-------|-------|---------|
| User | Tài khoản | 1-1 Member |
| Member | Thành viên | Self-ref parent-child |
| News | Tin tức | N-1 User |
| Event | Sự kiện | N-1 User |

## API Design

### Base URL
- Dev: `http://localhost:4000`
- Prod: Configurable via `.env`

### Auth
- JWT Bearer token (24h expiry)
- Roles: GUEST, MEMBER, ADMIN, SUPER_ADMIN

### Response Format
```json
{
  "success": true,
  "data": {},
  "message": "",
  "errors": []
}
```

## Security
- JWT + Passport authentication
- Role-based guards
- class-validator DTOs
- bcrypt password hashing
- .env for secrets