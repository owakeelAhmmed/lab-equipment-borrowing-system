import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import {
  BorrowRequestStatus,
  EquipmentStatus,
  Role,
} from "../../dist/generated/prisma/client.js";
import { prisma } from "../../dist/lib/prisma.js";
import { borrowingController } from "../../dist/modules/borrowing/borrowing.controller.js";
import { borrowingRepository } from "../../dist/modules/borrowing/borrowing.repository.js";
import { borrowingService } from "../../dist/modules/borrowing/borrowing.service.js";
import { equipmentRepository } from "../../dist/modules/equipment/equipment.repository.js";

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

describe("Borrowing Module Unit Tests", () => {
  it("submitRequest succeeds and logs history", async () => {
    const origTx = prisma.$transaction;
    Object.defineProperty(prisma, "$transaction", {
      value: async (fn) => fn({}),
      configurable: true,
    });
    const eqMock = mock.method(
      equipmentRepository,
      "findEquipmentById",
      async () => ({
        id: "e1",
        status: EquipmentStatus.AVAILABLE,
        availableQuantity: 5,
      }),
    );
    const createMock = mock.method(
      borrowingRepository,
      "createRequest",
      async () => ({ id: "r1", status: BorrowRequestStatus.PENDING }),
    );
    const histMock = mock.method(
      borrowingRepository,
      "createHistoryEntry",
      async () => ({}),
    );

    const now = Date.now();
    const res = await borrowingService.submitRequest("u1", {
      equipmentId: "e1",
      quantity: 2,
      purpose: "Lab",
      requestedStart: new Date(now + 3600_000),
      requestedEnd: new Date(now + 7200_000),
    });
    assert.equal(res.id, "r1");
    assert.equal(histMock.mock.callCount(), 1);

    Object.defineProperty(prisma, "$transaction", { value: origTx, configurable: true });
    eqMock.mock.restore();
    createMock.mock.restore();
    histMock.mock.restore();
  });

  it("submitRequest rejects invalid dates, missing/unavailable equipment, and insufficient stock", async () => {
    const now = Date.now();
    await assert.rejects(
      () =>
        borrowingService.submitRequest("u1", {
          equipmentId: "e1",
          quantity: 1,
          purpose: "Lab",
          requestedStart: new Date(now + 7200_000),
          requestedEnd: new Date(now + 3600_000),
        }),
      { statusCode: 400, code: "INVALID_DATE_RANGE" },
    );

    const eqMock = mock.method(
      equipmentRepository,
      "findEquipmentById",
      async () => null,
    );
    await assert.rejects(
      () =>
        borrowingService.submitRequest("u1", {
          equipmentId: "e1",
          quantity: 1,
          purpose: "Lab",
          requestedStart: new Date(now + 3600_000),
          requestedEnd: new Date(now + 7200_000),
        }),
      { statusCode: 404, code: "NOT_FOUND" },
    );

    eqMock.mock.mockImplementation(async () => ({
      id: "e1",
      status: EquipmentStatus.MAINTENANCE,
      availableQuantity: 1,
    }));
    await assert.rejects(
      () =>
        borrowingService.submitRequest("u1", {
          equipmentId: "e1",
          quantity: 1,
          purpose: "Lab",
          requestedStart: new Date(now + 3600_000),
          requestedEnd: new Date(now + 7200_000),
        }),
      { statusCode: 409, code: "EQUIPMENT_UNAVAILABLE" },
    );

    eqMock.mock.mockImplementation(async () => ({
      id: "e1",
      status: EquipmentStatus.AVAILABLE,
      availableQuantity: 1,
    }));
    await assert.rejects(
      () =>
        borrowingService.submitRequest("u1", {
          equipmentId: "e1",
          quantity: 5,
          purpose: "Lab",
          requestedStart: new Date(now + 3600_000),
          requestedEnd: new Date(now + 7200_000),
        }),
      { statusCode: 409, code: "INSUFFICIENT_STOCK" },
    );
    eqMock.mock.restore();
  });

  it("listMyRequests, listAllRequests, and getRequestDetails work and enforce ownership", async () => {
    const findManyMock = mock.method(
      borrowingRepository,
      "findMany",
      async () => ({ items: [{ id: "r1" }], total: 1 }),
    );
    const myRes = await borrowingService.listMyRequests("u1", {
      page: 1,
      limit: 10,
      search: "osc",
      status: BorrowRequestStatus.PENDING,
    });
    assert.equal(myRes.items.length, 1);

    const allRes = await borrowingService.listAllRequests({
      page: 1,
      limit: 10,
    });
    assert.equal(allRes.pagination.total, 1);
    findManyMock.mock.restore();

    const detMock = mock.method(
      borrowingRepository,
      "findByIdWithDetails",
      async () => null,
    );
    await assert.rejects(
      () =>
        borrowingService.getRequestDetails("r1", {
          id: "u1",
          role: Role.STUDENT,
        }),
      { statusCode: 404, code: "NOT_FOUND" },
    );

    detMock.mock.mockImplementation(async () => ({ id: "r1", userId: "u2" }));
    await assert.rejects(
      () =>
        borrowingService.getRequestDetails("r1", {
          id: "u1",
          role: Role.STUDENT,
        }),
      { statusCode: 403, code: "FORBIDDEN" },
    );

    const ok = await borrowingService.getRequestDetails("r1", {
      id: "staff1",
      role: Role.STAFF,
    });
    assert.equal(ok.id, "r1");
    detMock.mock.restore();
  });

  it("approveRequest, rejectRequest, and cancelRequest enforce all rules", async () => {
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
      () => borrowingService.approveRequest("r1", "staff1"),
      { statusCode: 404 },
    );
    await assert.rejects(
      () => borrowingService.rejectRequest("r1", "staff1"),
      { statusCode: 404 },
    );
    await assert.rejects(
      () => borrowingService.cancelRequest("r1", "u1"),
      { statusCode: 404 },
    );

    findMock.mock.mockImplementation(async () => ({
      id: "r1",
      userId: "staff1",
      status: BorrowRequestStatus.PENDING,
      quantity: 1,
      equipment: { availableQuantity: 5 },
    }));
    await assert.rejects(
      () => borrowingService.approveRequest("r1", "staff1"),
      { statusCode: 403, code: "SELF_APPROVAL_FORBIDDEN" },
    );
    await assert.rejects(
      () => borrowingService.rejectRequest("r1", "staff1"),
      { statusCode: 403, code: "SELF_REVIEW_FORBIDDEN" },
    );

    findMock.mock.mockImplementation(async () => ({
      id: "r1",
      userId: "u1",
      status: BorrowRequestStatus.RETURNED,
      quantity: 1,
      equipment: { availableQuantity: 5 },
    }));
    await assert.rejects(
      () => borrowingService.approveRequest("r1", "staff1"),
      { statusCode: 409, code: "INVALID_STATUS_TRANSITION" },
    );
    await assert.rejects(
      () => borrowingService.rejectRequest("r1", "staff1"),
      { statusCode: 409, code: "INVALID_STATUS_TRANSITION" },
    );
    await assert.rejects(
      () => borrowingService.cancelRequest("r1", "u1"),
      { statusCode: 409, code: "INVALID_STATUS_TRANSITION" },
    );
    await assert.rejects(
      () => borrowingService.cancelRequest("r1", "u2"),
      { statusCode: 403, code: "FORBIDDEN" },
    );

    // Success paths
    findMock.mock.mockImplementation(async () => ({
      id: "r1",
      userId: "u1",
      status: BorrowRequestStatus.PENDING,
      quantity: 1,
      equipment: { availableQuantity: 5 },
    }));
    const updMock = mock.method(
      borrowingRepository,
      "updateStatus",
      async (_id, data) => ({ id: "r1", status: data.status }),
    );
    const histMock = mock.method(
      borrowingRepository,
      "createHistoryEntry",
      async () => ({}),
    );

    const appRes = await borrowingService.approveRequest("r1", "staff1", "ok");
    assert.equal(appRes.status, BorrowRequestStatus.APPROVED);

    const rejRes = await borrowingService.rejectRequest("r1", "staff1", "no");
    assert.equal(rejRes.status, BorrowRequestStatus.REJECTED);

    const canRes = await borrowingService.cancelRequest("r1", "u1");
    assert.equal(canRes.status, BorrowRequestStatus.CANCELLED);

    Object.defineProperty(prisma, "$transaction", { value: origTx, configurable: true });
    findMock.mock.restore();
    updMock.mock.restore();
    histMock.mock.restore();
  });

  it("BorrowingController delegates all endpoints", async () => {
    const mocks = [
      mock.method(borrowingService, "submitRequest", async () => ({ id: "r1" })),
      mock.method(borrowingService, "listMyRequests", async () => ({ items: [] })),
      mock.method(borrowingService, "listAllRequests", async () => ({ items: [] })),
      mock.method(borrowingService, "getRequestDetails", async () => ({ id: "r1" })),
      mock.method(borrowingService, "approveRequest", async () => ({ id: "r1" })),
      mock.method(borrowingService, "rejectRequest", async () => ({ id: "r1" })),
      mock.method(borrowingService, "cancelRequest", async () => ({ id: "r1" })),
    ];

    const res = createMockRes();
    res.locals.validatedQuery = { page: 1, limit: 10 };
    const req = { user: { id: "u1" }, params: { id: "r1" }, body: {} };

    await borrowingController.submitRequest(req, res, () => { });
    assert.equal(res.statusCode, 201);
    await borrowingController.listMyRequests(req, res, () => { });
    await borrowingController.listAllRequests(req, res, () => { });
    await borrowingController.getRequestDetails(req, res, () => { });
    await borrowingController.approveRequest(req, res, () => { });
    await borrowingController.rejectRequest(req, res, () => { });
    await borrowingController.cancelRequest(req, res, () => { });
    assert.equal(res.statusCode, 200);

    mocks.forEach((m) => m.mock.restore());
  });

  it("prevents duplicate active requests and allows non-active or different requests", async () => {
    const start = new Date(Date.now() + 86400000).toISOString();
    const end = new Date(Date.now() + 172800000).toISOString();

    mock.method(equipmentRepository, "findEquipmentById", async (id) => ({
      id,
      status: EquipmentStatus.AVAILABLE,
      availableQuantity: 5,
    }));
    mock.method(borrowingRepository, "createRequest", async (userId, data) => ({
      id: `req-${userId}-${data.equipmentId}`,
      userId,
      equipmentId: data.equipmentId,
      status: BorrowRequestStatus.PENDING,
    }));
    mock.method(borrowingRepository, "createHistoryEntry", async () => ({}));

    const findActiveMock = mock.method(
      borrowingRepository,
      "findActiveRequestForEquipment",
      async () => null,
    );

    // 1-3: PENDING, APPROVED, ISSUED block another request
    for (const status of [
      BorrowRequestStatus.PENDING,
      BorrowRequestStatus.APPROVED,
      BorrowRequestStatus.ISSUED,
    ]) {
      findActiveMock.mock.mockImplementation(async () => ({
        id: "existing-1",
        status,
      }));
      await assert.rejects(
        () =>
          borrowingService.submitRequest("student-1", {
            equipmentId: "eq-1",
            quantity: 1,
            purpose: "Lab work",
            requestedStart: start,
            requestedEnd: end,
          }),
        { statusCode: 409, code: "DUPLICATE_ACTIVE_REQUEST" },
      );
    }

    // 4-8: REJECTED, CANCELLED, RETURNED, different student, or different equipment are allowed
    // (findActiveRequestForEquipment returns null for all of those)
    findActiveMock.mock.mockImplementation(async () => null);

    const res1 = await borrowingService.submitRequest("student-1", {
      equipmentId: "eq-1",
      quantity: 1,
      purpose: "Retry after rejected/cancelled/returned",
      requestedStart: start,
      requestedEnd: end,
    });
    assert.equal(res1.status, BorrowRequestStatus.PENDING);

    const res2 = await borrowingService.submitRequest("student-2", {
      equipmentId: "eq-1",
      quantity: 1,
      purpose: "Different student same equipment",
      requestedStart: start,
      requestedEnd: end,
    });
    assert.equal(res2.userId, "student-2");

    const res3 = await borrowingService.submitRequest("student-1", {
      equipmentId: "eq-2",
      quantity: 1,
      purpose: "Same student different equipment",
      requestedStart: start,
      requestedEnd: end,
    });
    assert.equal(res3.equipmentId, "eq-2");
  });
});
