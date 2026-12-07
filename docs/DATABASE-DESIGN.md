# Database Design

PostgreSQL 18 + Prisma ORM 7 (`@prisma/adapter-pg`).

## Models
- **Better Auth**: `User` (extended with `role`, `studentId`, `department`, `isActive`), `Session`, `Account`, `Verification`.
- **Inventory**: `EquipmentCategory`, `Equipment` (`totalQuantity`, `availableQuantity`, `status`).
- **Borrowing Lifecycle**: `BorrowRequest`, `Issuance` (1:1), `ReturnRecord` (1:1), `BorrowingHistory` (audit trail).

## Stock Reservation Policy
- Physical stock (`Equipment.availableQuantity`) is **not** decremented on `APPROVED`.
- Stock is decremented atomically inside `prisma.$transaction` at **issuance** (`POST /api/issuing`) using a conditional `updateMany` (`availableQuantity >= quantity`).
- Stock is restored inside `prisma.$transaction` at **return** (`POST /api/returns`) unless `conditionIn === LOST`.
