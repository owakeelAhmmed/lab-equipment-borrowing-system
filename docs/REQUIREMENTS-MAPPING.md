# Requirements Mapping — Lab Equipment Borrowing & Tracking System

> **Note:** `docs/SRS/` currently contains no uploaded SRS document. This mapping is derived from the project scope and core requirements defined for the WDB Lab Equipment Borrowing & Tracking System.

| Req ID | Requirement Description | Frontend Implementation | Backend Implementation | Database Dependency | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| **REQ-01** | User registration, login, logout, and session persistence | `frontend/src/app/(auth)/login/`, `register/`, `authClient` | Better Auth handler (`/api/auth/*`) in `backend/src/app.ts` | `user`, `session`, `account`, `verification` | P0 (Critical) | **Partial** (Backend Better Auth + `authClient` ready; `(auth)` UI pages missing) |
| **REQ-02** | Role-based access control (`STUDENT`, `STAFF`, `ADMIN`) | Protected `(dashboard)` layout & role-aware navigation | `requireAuth` & `requireRole` middleware in `backend/src/middleware/` | `User.role` enum (`STUDENT`, `STAFF`, `ADMIN`) | P0 (Critical) | **Missing** |
| **REQ-03** | Equipment category management (create, list, update) | `(dashboard)/equipment/categories/` UI | `backend/src/modules/equipment/` category routes & validators | `EquipmentCategory` | P0 (Critical) | **Missing** |
| **REQ-04** | Equipment inventory management (CRUD, asset code, quantity, status, search/filter) | `(dashboard)/equipment/` catalog & admin form | `backend/src/modules/equipment/` CRUD routes & validators | `Equipment` (`totalQuantity`, `availableQuantity`, `status`) | P0 (Critical) | **Missing** |
| **REQ-05** | Borrowing request submission & cancellation by borrowers | `(dashboard)/requests/` request form & list | `backend/src/modules/borrowing/` routes & validators | `BorrowRequest` (`PENDING`, `CANCELLED`) | P0 (Critical) | **Missing** |
| **REQ-06** | Borrowing request approval / rejection by lab staff | `(dashboard)/requests/` staff approval queue | `backend/src/modules/borrowing/` review endpoints | `BorrowRequest` (`APPROVED`, `REJECTED`, `reviewedById`) | P0 (Critical) | **Missing** |
| **REQ-07** | Equipment issuing (handover, due date, condition out, atomic stock decrement) | `(dashboard)/issuing/` issue workflow | `backend/src/modules/issuing/` transactional service & routes | `Issuance`, `Equipment.availableQuantity`, `BorrowRequest` (`ISSUED`) | P0 (Critical) | **Missing** |
| **REQ-08** | Equipment return & condition logging (atomic stock increment, damaged/lost handling) | `(dashboard)/returns/` return workflow | `backend/src/modules/returns/` transactional service & routes | `ReturnRecord`, `Equipment.availableQuantity`, `BorrowRequest` (`RETURNED`) | P0 (Critical) | **Missing** |
| **REQ-09** | Borrowing status tracking & audit history | `(dashboard)/history/` & status badges | `BorrowingHistory` logging on state transitions + read endpoint | `BorrowingHistory` | P1 (High) | **Missing** |
| **REQ-10** | Role-based dashboard summary (counts, active/overdue items) | `(dashboard)/page.tsx` summary cards | Dashboard summary endpoint | `Equipment`, `BorrowRequest`, `Issuance` | P1 (High) | **Missing** |
