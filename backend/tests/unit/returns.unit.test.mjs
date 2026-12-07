import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import {
  BorrowRequestStatus,
  ItemCondition,
  Role,
} from "../../dist/generated/prisma/client.js";
import { prisma } from "../../dist/lib/prisma.js";
import { borrowingRepository } from "../../dist/modules/borrowing/borrowing.repository.js";
import { equipmentRepository } from "../../dist/modules/equipment/equipment.repository.js";
import { returnsController } from "../../dist/modules/returns/returns.controller.js";
import { returnsRepository } from "../../dist/modules/returns/returns.repository.js";
import { returnsService } from "../../dist/modules/returns/returns.service.js";

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    locals: {},
    status(c) {
      this.statusCode = c;
      return this;
    },
    json(p) {
      this.body = p;
      return this;
    },
  };
}

describe("Returns & Overdue Module Unit Tests", () => {
  it("recordReturn handles 404, duplicate, invalid status, GOOD, and LOST", async () => {
    const origTx = prisma.$transaction;
    Object.defineProperty(prisma, "$transaction", {
      value: async (fn) => fn({}),
      configurable: true,
    });

    const findMock = mock.method(
      borrowingRepository,
      "findByIdForUpdate",
      async () => null,
    );
    await assert.rejects(
      () => returnsService.recordReturn("s1", { borrowRequestId: "r1", conditionIn: ItemCondition.GOOD }),
      { statusCode: 404, code: "NOT_FOUND" },
    );

    findMock.mock.mockImplementation(async () => ({
      id: "r1",
      returnRecord: { id: "ret1" },
    }));
    await assert.rejects(
      () => returnsService.recordReturn("s1", { borrowRequestId: "r1", conditionIn: ItemCondition.GOOD }),
      { statusCode: 409, code: "DUPLICATE_RETURN" },
    );

    findMock.mock.mockImplementation(async () => ({
      id: "r1",
      status: BorrowRequestStatus.PENDING,
      returnRecord: null,
    }));
    await assert.rejects(
      () => returnsService.recordReturn("s1", { borrowRequestId: "r1", conditionIn: ItemCondition.GOOD }),
      { statusCode: 409, code: "INVALID_STATUS_TRANSITION" },
    );

    findMock.mock.mockImplementation(async () => ({
      id: "r1",
      equipmentId: "e1",
      quantity: 2,
      status: BorrowRequestStatus.ISSUED,
      returnRecord: null,
      issuance: { dueAt: new Date(Date.now() + 86400_000) },
    }));
    const createRetMock = mock.method(
      returnsRepository,
      "createReturnRecord",
      async () => ({ id: "ret1" }),
    );
    const incMock = mock.method(
      equipmentRepository,
      "incrementStock",
      async () => ({}),
    );
    const updMock = mock.method(
      borrowingRepository,
      "updateStatus",
      async () => ({}),
    );
    const histMock = mock.method(
      borrowingRepository,
      "createHistoryEntry",
      async () => ({}),
    );

    await returnsService.recordReturn("s1", {
      borrowRequestId: "r1",
      conditionIn: ItemCondition.GOOD,
    });
    assert.equal(incMock.mock.callCount(), 1);

    await returnsService.recordReturn("s1", {
      borrowRequestId: "r1",
      conditionIn: ItemCondition.LOST,
    });
    assert.equal(incMock.mock.callCount(), 1);

    Object.defineProperty(prisma, "$transaction", { value: origTx, configurable: true });
    findMock.mock.restore();
    createRetMock.mock.restore();
    incMock.mock.restore();
    updMock.mock.restore();
    histMock.mock.restore();
  });

  it("markOverdue handles empty and non-empty overdue lists", async () => {
    const findOverdueMock = mock.method(
      returnsRepository,
      "findOverdueIssuedRequests",
      async () => [],
    );
    assert.deepEqual(await returnsService.markOverdue("s1"), { updatedCount: 0 });

    const origTx = prisma.$transaction;
    Object.defineProperty(prisma, "$transaction", {
      value: async (fn) => fn({}),
      configurable: true,
    });
    findOverdueMock.mock.mockImplementation(async () => [{ id: "r1" }, { id: "r2" }]);
    const markMock = mock.method(returnsRepository, "markRequestsOverdue", async () => ({}));
    const histMock = mock.method(borrowingRepository, "createHistoryEntries", async () => ({}));

    const res = await returnsService.markOverdue("s1");
    assert.equal(res.updatedCount, 2);

    Object.defineProperty(prisma, "$transaction", { value: origTx, configurable: true });
    findOverdueMock.mock.restore();
    markMock.mock.restore();
    histMock.mock.restore();
  });

  it("listAllReturns, listMyReturns, getReturnById, and ReturnsController work", async () => {
    const findManyMock = mock.method(returnsRepository, "findMany", async () => ({
      items: [{ id: "ret1" }],
      total: 1,
    }));
    assert.equal((await returnsService.listAllReturns({ page: 1, limit: 10 })).items.length, 1);
    assert.equal((await returnsService.listMyReturns("u1", { page: 1, limit: 10 })).items.length, 1);
    findManyMock.mock.restore();

    const findMock = mock.method(returnsRepository, "findById", async () => null);
    await assert.rejects(
      () => returnsService.getReturnById("ret1", { id: "u1", role: Role.STUDENT }),
      { statusCode: 404 },
    );
    findMock.mock.mockImplementation(async () => ({
      id: "ret1",
      borrowRequest: { userId: "u2" },
    }));
    await assert.rejects(
      () => returnsService.getReturnById("ret1", { id: "u1", role: Role.STUDENT }),
      { statusCode: 403, code: "FORBIDDEN" },
    );
    assert.equal((await returnsService.getReturnById("ret1", { id: "s1", role: Role.STAFF })).id, "ret1");
    findMock.mock.restore();

    const cMocks = [
      mock.method(returnsService, "recordReturn", async () => ({ returnRecord: { id: "ret1" } })),
      mock.method(returnsService, "listAllReturns", async () => ({ items: [] })),
      mock.method(returnsService, "listMyReturns", async () => ({ items: [] })),
      mock.method(returnsService, "getReturnById", async () => ({ id: "ret1" })),
      mock.method(returnsService, "markOverdue", async () => ({ updatedCount: 0 })),
    ];
    const res = createMockRes();
    res.locals.validatedQuery = { page: 1, limit: 10 };
    const req = { user: { id: "u1" }, params: { id: "ret1" }, body: {} };
    await returnsController.recordReturn(req, res, () => {});
    assert.equal(res.statusCode, 201);
    await returnsController.listAllReturns(req, res, () => {});
    await returnsController.listMyReturns(req, res, () => {});
    await returnsController.getReturnById(req, res, () => {});
    await returnsController.markOverdue(req, res, () => {});
    assert.equal(res.statusCode, 200);
    cMocks.forEach((m) => m.mock.restore());
  });
});
