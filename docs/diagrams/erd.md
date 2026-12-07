# Proposed Database ERD — Lab Equipment Borrowing & Tracking System

> **Status:** Proposed for review. Production `backend/prisma/schema.prisma` has **not** been modified yet.

## Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Session : has
    User ||--o{ Account : has
    User ||--o{ BorrowRequest : submits
    User ||--o{ BorrowRequest : reviews
    User ||--o{ Issuance : issues
    User ||--o{ ReturnRecord : receives
    User ||--o{ BorrowingHistory : performs

    EquipmentCategory ||--o{ Equipment : categorizes
    Equipment ||--o{ BorrowRequest : requested_in

    BorrowRequest ||--o| Issuance : fulfilled_by
    BorrowRequest ||--o| ReturnRecord : closed_by
    BorrowRequest ||--o{ BorrowingHistory : logs

    User {
        string id PK
        string name
        string email UK
        boolean emailVerified
        string image
        enum role "STUDENT | STAFF | ADMIN"
        string studentId UK "nullable"
        string department "nullable"
        boolean isActive "default true"
        datetime createdAt
        datetime updatedAt
    }

    EquipmentCategory {
        string id PK
        string name UK
        string description "nullable"
        datetime createdAt
        datetime updatedAt
    }

    Equipment {
        string id PK
        string name
        string code UK "Asset tag"
        string description "nullable"
        string categoryId FK
        int totalQuantity
        int availableQuantity
        enum status "AVAILABLE | MAINTENANCE | RETIRED"
        string location "nullable"
        datetime createdAt
        datetime updatedAt
    }

    BorrowRequest {
        string id PK
        string userId FK
        string equipmentId FK
        int quantity "default 1"
        string purpose
        datetime requestedStart
        datetime requestedEnd
        enum status "PENDING | APPROVED | REJECTED | ISSUED | RETURNED | OVERDUE | CANCELLED"
        string reviewedById FK "nullable"
        datetime reviewedAt "nullable"
        string reviewNote "nullable"
        datetime createdAt
        datetime updatedAt
    }

    Issuance {
        string id PK
        string borrowRequestId FK,UK
        string issuedById FK
        datetime issuedAt
        datetime dueAt
        enum conditionOut "GOOD | DAMAGED | LOST"
        string notes "nullable"
    }

    ReturnRecord {
        string id PK
        string borrowRequestId FK,UK
        string receivedById FK
        datetime returnedAt
        enum conditionIn "GOOD | DAMAGED | LOST"
        string notes "nullable"
    }

    BorrowingHistory {
        string id PK
        string borrowRequestId FK
        string actorId FK
        enum fromStatus "nullable"
        enum toStatus
        string note "nullable"
        datetime createdAt
    }
```

## Indexes & Constraints

- **Unique Constraints**: `User.email`, `User.studentId`, `EquipmentCategory.name`, `Equipment.code`, `Issuance.borrowRequestId`, `ReturnRecord.borrowRequestId`.
- **Indexes**:
  - `Equipment(categoryId)`, `Equipment(status)`
  - `BorrowRequest(userId)`, `BorrowRequest(equipmentId)`, `BorrowRequest(status)`
  - `Issuance(issuedById)`, `Issuance(dueAt)`
  - `ReturnRecord(receivedById)`
  - `BorrowingHistory(borrowRequestId)`, `BorrowingHistory(actorId)`

## Status Transitions & Validation Rules

1. **BorrowRequest Lifecycle**:
   - `PENDING` → `APPROVED` | `REJECTED` (Staff/Admin only)
   - `PENDING` → `CANCELLED` (Requesting Student only)
   - `APPROVED` → `ISSUED` (Staff/Admin only, creates `Issuance` + decrements `Equipment.availableQuantity` in `$transaction`)
   - `ISSUED` / `OVERDUE` → `RETURNED` (Staff/Admin only, creates `ReturnRecord` + increments `Equipment.availableQuantity` in `$transaction` unless `conditionIn == LOST`)
2. **Stock & Date Validation**:
   - `quantity >= 1` and `quantity <= Equipment.availableQuantity`
   - `0 <= availableQuantity <= totalQuantity`
   - `requestedEnd > requestedStart`
   - Only `Equipment.status == AVAILABLE` can be requested or issued.
