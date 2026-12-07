# API Reference — Lab Equipment Borrowing & Tracking System

Base URL (local): `http://localhost:5000`

All `/api/*` endpoints (except Better Auth's `/api/auth/*`) return a consistent JSON envelope:

```json
// Success
{ "success": true, "data": {}, "message": "Optional message" }

// Error
{ "success": false, "error": { "code": "ERROR_CODE", "message": "Human-readable message", "details": {} } }
```

---

## 1. Health & Authentication

| Method | Path | Auth | Roles | Purpose |
| --- | --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Any | Service health check |
| `ALL` | `/api/auth/*splat` | Public / Session | Any | Better Auth endpoints (`sign-up/email`, `sign-in/email`, `get-session`, `sign-out`) |

---

## 2. Users (`/api/users`)

| Method | Path | Auth | Roles | Body / Query |
| --- | --- | --- | --- | --- |
| `GET` | `/api/users/me` | Required | Any | — |
| `PATCH` | `/api/users/me` | Required | Any | `{ name?, department?, studentId? }` (strict) |
| `GET` | `/api/users` | Required | `STAFF`, `ADMIN` | — |
| `GET` | `/api/users/:id` | Required | Owner or `ADMIN` | — |
| `PATCH` | `/api/users/:id` | Required | `ADMIN` | `{ role?, isActive?, department?, studentId? }` |

---

## 3. Categories (`/api/categories`)

| Method | Path | Auth | Roles | Body / Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/categories` | Required | Any | Lists categories with `_count.equipment` |
| `GET` | `/api/categories/:id` | Required | Any | Category details |
| `POST` | `/api/categories` | Required | `STAFF`, `ADMIN` | `{ name, description? }` (`409 CONFLICT` on duplicate) |
| `PATCH` | `/api/categories/:id` | Required | `STAFF`, `ADMIN` | `{ name?, description? }` |
| `DELETE` | `/api/categories/:id` | Required | `STAFF`, `ADMIN` | `409 CATEGORY_IN_USE` if equipment assigned |

---

## 4. Equipment (`/api/equipment`)

| Method | Path | Auth | Roles | Body / Query / Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/equipment` | Required | Any | Query: `search`, `categoryId`, `status` (`AVAILABLE\|MAINTENANCE\|RETIRED`), `availableOnly` (`true\|false`), `page` (default `1`), `limit` (1–100, default `20`), `sortBy` (`name\|code\|createdAt\|availableQuantity\|totalQuantity`), `sortOrder` (`asc\|desc`) |
| `GET` | `/api/equipment/:id` | Required | Any | Equipment details + `category` |
| `POST` | `/api/equipment` | Required | `STAFF`, `ADMIN` | `{ name, code, categoryId, totalQuantity, availableQuantity?, description?, status?, location? }` |
| `PATCH` | `/api/equipment/:id` | Required | `STAFF`, `ADMIN` | Partial update; validates `availableQuantity <= totalQuantity` |
| `DELETE` | `/api/equipment/:id` | Required | `STAFF`, `ADMIN` | `409 EQUIPMENT_IN_USE` if borrow requests exist |

---

## 5. Borrowing (`/api/borrowing`)

| Method | Path | Auth | Roles | Body / Query / Notes |
| --- | --- | --- | --- | --- |
| `POST` | `/api/borrowing` | Required | Any | `{ equipmentId, quantity? (default 1), purpose, requestedStart, requestedEnd }` |
| `GET` | `/api/borrowing/my` | Required | Any | Query: `status`, `search`, `equipmentId`, `page`, `limit` |
| `GET` | `/api/borrowing` | Required | `STAFF`, `ADMIN` | Query: `status`, `search`, `equipmentId`, `page`, `limit` |
| `GET` | `/api/borrowing/:id` | Required | Owner, `STAFF`, `ADMIN` | Includes `issuance`, `returnRecord`, `history` |
| `PATCH` | `/api/borrowing/:id/approve` | Required | `STAFF`, `ADMIN` | `{ note? }` (`PENDING` → `APPROVED`; cannot self-approve) |
| `PATCH` | `/api/borrowing/:id/reject` | Required | `STAFF`, `ADMIN` | `{ note? }` (`PENDING` → `REJECTED`; cannot self-reject) |
| `PATCH` | `/api/borrowing/:id/cancel` | Required | Owner | `PENDING`/`APPROVED` → `CANCELLED` |

---

## 6. Issuing (`/api/issuing`)

| Method | Path | Auth | Roles | Body / Query / Notes |
| --- | --- | --- | --- | --- |
| `POST` | `/api/issuing` | Required | `STAFF`, `ADMIN` | `{ borrowRequestId, dueAt, conditionOut? (GOOD\|DAMAGED\|LOST), notes? }` — atomically decrements `availableQuantity` |
| `GET` | `/api/issuing/my` | Required | Any | Query: `page`, `limit` |
| `GET` | `/api/issuing` | Required | `STAFF`, `ADMIN` | Query: `page`, `limit` |
| `GET` | `/api/issuing/:id` | Required | Owner, `STAFF`, `ADMIN` | Issuance details |

---

## 7. Returns & Overdue (`/api/returns`)

| Method | Path | Auth | Roles | Body / Query / Notes |
| --- | --- | --- | --- | --- |
| `POST` | `/api/returns` | Required | `STAFF`, `ADMIN` | `{ borrowRequestId, conditionIn? (GOOD\|DAMAGED\|LOST), notes? }` — restores stock unless `LOST` |
| `GET` | `/api/returns/my` | Required | Any | Query: `page`, `limit` |
| `GET` | `/api/returns` | Required | `STAFF`, `ADMIN` | Query: `page`, `limit` |
| `GET` | `/api/returns/:id` | Required | Owner, `STAFF`, `ADMIN` | Return details |
| `POST` | `/api/returns/mark-overdue` | Required | `STAFF`, `ADMIN` | Marks past-due `ISSUED` requests as `OVERDUE` |

---

## 8. Dashboard (`/api/dashboard`)

| Method | Path | Auth | Roles | Query / Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/dashboard/summary` | Required | Any | `STAFF`/`ADMIN`: system totals; `STUDENT`: own request counts |
| `GET` | `/api/dashboard/recent-activities` | Required | Any | Query: `page`, `limit` (scoped to own for `STUDENT`) |
| `GET` | `/api/dashboard/equipment-status` | Required | Any | Equipment count & quantity grouped by `EquipmentStatus` |
| `GET` | `/api/dashboard/borrowing-statistics` | Required | Any | Request counts grouped by `BorrowRequestStatus` (scoped for `STUDENT`) |
