# API Documentation

Base URL (local): `http://localhost:5000`

All JSON responses follow a standard envelope:
- Success: `{ "success": true, "data": ..., "message": "..." }`
- Error: `{ "success": false, "error": { "code": "...", "message": "...", "details": ... } }`

## Health & Auth
- `GET /api/health` — Public health check (`200 OK`).
- `ALL /api/auth/*` — Better Auth endpoints (`sign-up/email`, `sign-in/email`, `get-session`, `sign-out`).

## Users (`/api/users`)
- `GET /api/users/me` — Authenticated user profile & role.
- `GET /api/users` — List users (`STAFF`, `ADMIN`).
- `PATCH /api/users/:id` — Update user `role`, `isActive`, `department`, `studentId` (`ADMIN`).

## Categories (`/api/categories`) & Equipment (`/api/equipment`)
- `GET /api/categories` — List categories (`Authenticated`).
- `POST /api/categories`, `PATCH /api/categories/:id`, `DELETE /api/categories/:id` — Manage categories (`STAFF`, `ADMIN`).
- `GET /api/equipment` — List/search/filter/paginate equipment (`search`, `categoryId`, `status`, `availableOnly`, `page`, `limit`).
- `GET /api/equipment/:id` — Equipment details (`Authenticated`).
- `POST /api/equipment`, `PATCH /api/equipment/:id`, `DELETE /api/equipment/:id` — Manage equipment (`STAFF`, `ADMIN`).

## Borrowing (`/api/borrowing`)
- `POST /api/borrowing` — Submit borrowing request (`Authenticated`).
- `GET /api/borrowing/my` — List own requests (`Authenticated`).
- `GET /api/borrowing` — List all requests (`STAFF`, `ADMIN`).
- `GET /api/borrowing/:id` — Request details + history (`Owner`, `STAFF`, `ADMIN`).
- `PATCH /api/borrowing/:id/approve` — Approve `PENDING` request (`STAFF`, `ADMIN`, cannot self-approve).
- `PATCH /api/borrowing/:id/reject` — Reject `PENDING` request (`STAFF`, `ADMIN`, cannot self-reject).
- `PATCH /api/borrowing/:id/cancel` — Cancel `PENDING`/`APPROVED` request (`Owner`).

## Issuing (`/api/issuing`) & Returns (`/api/returns`)
- `POST /api/issuing` — Issue `APPROVED` request & decrement `availableQuantity` atomically (`STAFF`, `ADMIN`).
- `POST /api/returns` — Record return & restore `availableQuantity` unless `LOST` (`STAFF`, `ADMIN`).
- `POST /api/returns/mark-overdue` — Mark past-due `ISSUED` requests as `OVERDUE` (`STAFF`, `ADMIN`).

## Dashboard (`/api/dashboard`)
- `GET /api/dashboard/summary` — Role-specific summary metrics & recent `BorrowingHistory` (`Authenticated`).
