# Five-Day Development Plan

## Day 1 — Schema, Auth UI & RBAC Foundation
- **Targets**: Review & apply domain Prisma migration (`User.role`, `EquipmentCategory`, `Equipment`, `BorrowRequest`, `Issuance`, `ReturnRecord`, `BorrowingHistory`); implement `requireAuth` & `requireRole` middleware; build `(auth)/login`, `(auth)/register`, and `(dashboard)` shell.
- **Checkpoint**: Authenticated user can register, log in, and access role-protected dashboard shell.

## Day 2 — Equipment & Categories Management
- **Targets**: Implement `backend/src/modules/equipment/` (categories + equipment CRUD, search/filter, validation); build `frontend/src/app/(dashboard)/equipment/` catalog and Staff/Admin management UI.
- **Checkpoint**: Staff/Admin can create categories and equipment; Students can browse available equipment.

## Day 3 — Borrowing Requests & Staff Approval
- **Targets**: Implement `backend/src/modules/borrowing/` (submit, list, cancel, approve/reject); build `frontend/src/app/(dashboard)/requests/` for borrowers and staff approval queue.
- **Checkpoint**: Student submits request → Staff approves or rejects → status updates in PostgreSQL.

## Day 4 — Issuing, Returns, History & Dashboard
- **Targets**: Implement `backend/src/modules/issuing/` and `backend/src/modules/returns/` using Prisma `$transaction` + `BorrowingHistory`; build `(dashboard)/issuing/`, `(dashboard)/returns/`, `(dashboard)/history/`, and dashboard summary cards.
- **Checkpoint**: Full end-to-end lifecycle (`PENDING` → `APPROVED` → `ISSUED` → `RETURNED`) updates `availableQuantity` atomically.

## Day 5 — Integration, Testing, Documentation & Viva Prep
- **Targets**: Run `npm run lint`, `npm run typecheck`, `npm run build`, and `npm test` in both `frontend/` and `backend/`; complete `docs/SRS/`, `docs/API-DOCUMENTATION.md`, and `docs/screenshots/`; verify deployment/demo environment and rehearse 5-member viva.
- **Checkpoint**: Clean `develop` → `main` PR merge with passing CI (`frontend-ci.yml`, `backend-ci.yml`).
