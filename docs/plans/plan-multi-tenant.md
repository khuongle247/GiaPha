# Kiến trúc: Nền tảng Gia phả Đa Gia đình (Multi-Tenant FamilyTree)

> Trạng thái: **ĐÃ TRIỂN KHAI PHASE 1–8 (MVP hoàn chỉnh)** — chi tiết kế hoạch gốc & test scenarios xem `logs/CHANGELOG.md` [2026-08-30].

## Nguyên tắc
1. **FamilyTree = ranh giới tenant.** Mọi entity (Person, Relationship, Event, NewsItem) đều gắn `familyTreeId`; API bắt buộc đi qua `FtMembershipGuard`.
2. **User ≠ Person.** Person tồn tại không cần tài khoản; User có thể claim 1 Person (mỗi Person tối đa 1 tài khoản — `personId UNIQUE`).
3. **Quan hệ huyết thống ≠ vai trò ứng dụng.** "Chú/Bác" là `Relationship`; quyền là `OWNER/ADMIN/EDITOR/VIEWER` trên `FamilyTreeMember`.
4. **Cùng họ không tự liên kết.** `surname` chỉ metadata.
5. **Invitation gắn Person** khi mời người đã có trên cây → accept = link membership↔person, không duplicate.
6. Backend chốt mọi authorization (guard + service same-tree validation); frontend chỉ ẩn/hiện.

## RBAC tóm tắt
| | VIEWER | EDITOR | ADMIN | OWNER |
|---|:-:|:-:|:-:|:-:|
| Xem | ✅ | ✅ | ✅ | ✅ |
| Thêm/sửa Person & Relationship | ❌ | ✅ | ✅ | ✅ |
| Xóa Person | ❌ | ❌ | ✅ | ✅ |
| Thành viên / Lời mời | ❌ | ❌ | ✅ | ✅ |
| Privacy/Settings/Transfer/Delete tree | ❌ | ❌ | ❌ | ✅ |

Owner bất biến: đúng 1 OWNER/cây (transaction trong `transferOwnership`); không kick OWNER; gán OWNER trực tiếp bị chặn (chỉ qua transfer).

## Privacy
- Cây: `PRIVATE` | `FAMILY_ONLY` | `PUBLIC` (PUBLIC cho phép đọc ẩn danh ở route chi tiết cây).
- Person: `hideLivingDetails` mặc định bật → ở chế độ public ẩn birthDate/bio/avatar của người còn sống.
- AuditLog ghi mọi mutation (actor, before/after, ip).

## Sơ đồ bảng (rút gọn)
```
users 1─n family_tree_members n─1 family_trees 1─n persons
                │                        │
                └ personId (claim, unique)│
                                  relationships (parent/child/partnerA/B cùng tree)
                                  invitations (token, personId?, expiresAt, status)
                                  audit_logs (familyTreeId, before/after)
                                  events / news_items
```

## Lộ trình tương lai (không thuộc MVP hiện tại)
- Change-request (EDITOR đề xuất → ADMIN duyệt) — schema Relationship/Audit đã đủ nền.
- Ảnh & tài liệu theo Person; email gửi lời mời thật (SMTP); notification; mobile qua REST hiện có.
- Trang audit-log UI trong workspace; import GEDCOM; QR mời.
