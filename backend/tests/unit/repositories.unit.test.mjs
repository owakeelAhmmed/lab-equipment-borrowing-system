import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import {
  BorrowRequestStatus,
  EquipmentStatus,
  ItemCondition,
} from "../../dist/generated/prisma/client.js";
import { borrowingRepository } from "../../dist/modules/borrowing/borrowing.repository.js";
import { dashboardRepository } from "../../dist/modules/dashboard/dashboard.repository.js";
import { equipmentRepository } from "../../dist/modules/equipment/equipment.repository.js";
import { issuingRepository } from "../../dist/modules/issuing/issuing.repository.js";
import { returnsRepository } from "../../dist/modules/returns/returns.repository.js";
import { usersRepository } from "../../dist/modules/users/users.repository.js";

describe("Repositories Unit Tests", () => {
  it("UsersRepository executes Prisma findAll, findById, and updateById", async () => {
    const db = {
      user: {
        findMany: mock.fn(async () => [{ id: "u1" }]),
        findUnique: mock.fn(async () => ({ id: "u1" })),
        update: mock.fn(async () => ({ id: "u1", name: "Updated" })),
      },
    };

    assert.equal((await usersRepository.findAll(db)).length, 1);
    assert.equal((await usersRepository.findById("u1", db)).id, "u1");
    assert.equal((await usersRepository.updateById("u1", { name: "Updated" }, db)).name, "Updated");
    assert.equal(db.user.findMany.mock.callCount(), 1);
    assert.equal(db.user.findUnique.mock.callCount(), 1);
    assert.equal(db.user.update.mock.callCount(), 1);
  });

  it("EquipmentRepository executes category and equipment Prisma operations", async () => {
    const db = {
      equipmentCategory: {
        findMany: mock.fn(async () => []),
        findUnique: mock.fn(async () => ({ id: "c1" })),
        create: mock.fn(async () => ({ id: "c1" })),
        update: mock.fn(async () => ({ id: "c1" })),
        delete: mock.fn(async () => ({ id: "c1" })),
      },
      equipment: {
        findMany: mock.fn(async () => [{ id: "e1" }]),
        count: mock.fn(async () => 1),
        findUnique: mock.fn(async () => ({ id: "e1" })),
        create: mock.fn(async () => ({ id: "e1" })),
        update: mock.fn(async () => ({ id: "e1" })),
        delete: mock.fn(async () => ({ id: "e1" })),
        updateMany: mock.fn(async () => ({ count: 1 })),
      },
    };

    await equipmentRepository.findAllCategories(db);
    await equipmentRepository.findCategoryById("c1", db);
    await equipmentRepository.createCategory({ name: "Optics" }, db);
    await equipmentRepository.updateCategory("c1", { name: "Optics 2" }, db);
    await equipmentRepository.deleteCategory("c1", db);

    const eqList = await equipmentRepository.findAllEquipment(
      {
        search: "scope",
        categoryId: "c1",
        status: EquipmentStatus.AVAILABLE,
        availableOnly: true,
        page: 1,
        limit: 10,
        sortBy: "name",
        sortOrder: "asc",
      },
      db,
    );
    assert.equal(eqList.total, 1);
    await equipmentRepository.findEquipmentById("e1", db);
    await equipmentRepository.createEquipment(
      { name: "Scope", code: "SC-1", categoryId: "c1", totalQuantity: 2, availableQuantity: 2 },
      db,
    );
    await equipmentRepository.updateEquipment("e1", { location: "Lab 1" }, db);
    await equipmentRepository.deleteEquipment("e1", db);
    await equipmentRepository.decrementStockIfAvailable("e1", 1, db);
    await equipmentRepository.incrementStock("e1", 1, db);

    assert.equal(db.equipment.updateMany.mock.callCount(), 1);
    assert.equal(db.equipment.update.mock.callCount(), 2);
  });

  it("BorrowingRepository executes request and history Prisma operations", async () => {
    const db = {
      borrowRequest: {
        create: mock.fn(async () => ({ id: "r1" })),
        findMany: mock.fn(async () => []),
        count: mock.fn(async () => 0),
        findUnique: mock.fn(async () => ({ id: "r1" })),
        update: mock.fn(async () => ({ id: "r1" })),
      },
      borrowingHistory: {
        create: mock.fn(async () => ({ id: "h1" })),
        createMany: mock.fn(async () => ({ count: 2 })),
      },
    };

    await borrowingRepository.createRequest(
      "u1",
      {
        equipmentId: "e1",
        quantity: 1,
        purpose: "Lab",
        requestedStart: new Date(),
        requestedEnd: new Date(),
      },
      db,
    );
    await borrowingRepository.findMany({}, { page: 1, limit: 10 }, true, db);
    await borrowingRepository.findByIdWithDetails("r1", db);
    await borrowingRepository.findByIdForUpdate("r1", db);
    await borrowingRepository.updateStatus("r1", { status: BorrowRequestStatus.APPROVED }, db);
    await borrowingRepository.createHistoryEntry(
      {
        borrowRequestId: "r1",
        actorId: "u1",
        fromStatus: null,
        toStatus: BorrowRequestStatus.PENDING,
        note: "init",
      },
      db,
    );
    await borrowingRepository.createHistoryEntries(
      [
        {
          borrowRequestId: "r1",
          actorId: "s1",
          fromStatus: BorrowRequestStatus.ISSUED,
          toStatus: BorrowRequestStatus.OVERDUE,
          note: "overdue",
        },
      ],
      db,
    );

    assert.equal(db.borrowRequest.create.mock.callCount(), 1);
    assert.equal(db.borrowingHistory.createMany.mock.callCount(), 1);
  });

  it("IssuingRepository and ReturnsRepository execute Prisma operations", async () => {
    const db = {
      issuance: {
        create: mock.fn(async () => ({ id: "i1" })),
        findMany: mock.fn(async () => []),
        count: mock.fn(async () => 0),
        findUnique: mock.fn(async () => null),
      },
      returnRecord: {
        create: mock.fn(async () => ({ id: "ret1" })),
        findMany: mock.fn(async () => []),
        count: mock.fn(async () => 0),
        findUnique: mock.fn(async () => null),
      },
      borrowRequest: {
        findMany: mock.fn(async () => []),
        updateMany: mock.fn(async () => ({ count: 0 })),
      },
    };

    await issuingRepository.createIssuance(
      { borrowRequestId: "r1", issuedById: "s1", dueAt: new Date(), conditionOut: ItemCondition.GOOD, notes: null },
      db,
    );
    await issuingRepository.findMany({}, { page: 1, limit: 10 }, db);
    await issuingRepository.findById("i1", db);

    await returnsRepository.createReturnRecord(
      { borrowRequestId: "r1", receivedById: "s1", returnedAt: new Date(), conditionIn: ItemCondition.GOOD, notes: null },
      db,
    );
    await returnsRepository.findMany({}, { page: 1, limit: 10 }, db);
    await returnsRepository.findById("ret1", db);
    await returnsRepository.findOverdueIssuedRequests(new Date(), db);
    await returnsRepository.markRequestsOverdue(["r1"], db);

    assert.equal(db.issuance.create.mock.callCount(), 1);
    assert.equal(db.returnRecord.create.mock.callCount(), 1);
  });

  it("DashboardRepository executes aggregate, count, groupBy, and findMany", async () => {
    const db = {
      equipment: {
        aggregate: mock.fn(async () => ({ _count: { id: 0 }, _sum: { totalQuantity: 0, availableQuantity: 0 } })),
        groupBy: mock.fn(async () => []),
      },
      borrowRequest: {
        count: mock.fn(async () => 0),
        groupBy: mock.fn(async () => []),
      },
      user: { count: mock.fn(async () => 0) },
      borrowingHistory: {
        findMany: mock.fn(async () => []),
        count: mock.fn(async () => 0),
      },
    };

    await dashboardRepository.getStaffSummaryData(new Date(), db);
    await dashboardRepository.getStudentSummaryData("u1", db);
    await dashboardRepository.getRecentActivities({ page: 1, limit: 10 }, "u1", db);
    await dashboardRepository.getEquipmentStatusBreakdown(db);
    await dashboardRepository.getBorrowingStatistics("u1", db);

    assert.equal(db.equipment.aggregate.mock.callCount(), 1);
    assert.equal(db.equipment.groupBy.mock.callCount(), 1);
    assert.equal(db.borrowRequest.groupBy.mock.callCount(), 1);
  });
});
