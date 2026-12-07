import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import { BorrowRequestStatus, Role } from "../../dist/generated/prisma/client.js";
import { prisma } from "../../dist/lib/prisma.js";
import { borrowingRepository } from "../../dist/modules/borrowing/borrowing.repository.js";
import { equipmentRepository } from "../../dist/modules/equipment/equipment.repository.js";
import { issuingController } from "../../dist/modules/issuing/issuing.controller.js";
import { issuingRepository } from "../../dist/modules/issuing/issuing.repository.js";
import { issuingService } from "../../dist/modules/issuing/issuing.service.js";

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

describe("Issuing Module Unit Tests", () => {
  it("issueEquipment covers success and all error branches", async () => {
    await assert.rejects(
      () =>
        issuingService.issueEquipment("staff1", {
          borrowRequestId: "r1",
          dueAt: new Date(Date.now() - 1000),
          conditionOut: "GOOD",
        }),
      { statusCode: 400, code: "INVALID_DUE_DATE" },
    );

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
      () =>
        issuingService.issueEquipment("staff1", {
          borrowRequestId: "r1",
          dueAt: new Date(Date.now() + 86400_000),
          conditionOut: "GOOD",
        }),
      { statusCode: 404, code: "NOT_FOUND" },
    );

    findMock.mock.mockImplementation(async () => ({
      id: "r1",
      status: BorrowRequestStatus.APPROVED,
      issuance: { id: "i1" },
    }));
    await assert.rejects(
      () =>
        issuingService.issueEquipment("staff1", {
          borrowRequestId: "r1",
          dueAt: new Date(Date.now() + 86400_000),
          conditionOut: "GOOD",
        }),
      { statusCode: 409, code: "DUPLICATE_ISSUANCE" },
    );

    findMock.mock.mockImplementation(async () => ({
      id: "r1",
      status: BorrowRequestStatus.PENDING,
      issuance: null,
    }));
    await assert.rejects(
      () =>
        issuingService.issueEquipment("staff1", {
          borrowRequestId: "r1",
          dueAt: new Date(Date.now() + 86400_000),
          conditionOut: "GOOD",
        }),
      { statusCode: 409, code: "INVALID_STATUS_TRANSITION" },
    );

    findMock.mock.mockImplementation(async () => ({
      id: "r1",
      equipmentId: "e1",
      quantity: 2,
      status: BorrowRequestStatus.APPROVED,
      issuance: null,
    }));
    const decMock = mock.method(
      equipmentRepository,
      "decrementStockIfAvailable",
      async () => ({ count: 0 }),
    );
    await assert.rejects(
      () =>
        issuingService.issueEquipment("staff1", {
          borrowRequestId: "r1",
          dueAt: new Date(Date.now() + 86400_000),
          conditionOut: "GOOD",
        }),
      { statusCode: 409, code: "INSUFFICIENT_STOCK" },
    );

    // Success path
    decMock.mock.mockImplementation(async () => ({ count: 1 }));
    const createIssMock = mock.method(
      issuingRepository,
      "createIssuance",
      async () => ({ id: "iss1" }),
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

    const issued = await issuingService.issueEquipment("staff1", {
      borrowRequestId: "r1",
      dueAt: new Date(Date.now() + 86400_000),
      conditionOut: "GOOD",
    });
    assert.equal(issued.id, "iss1");

    Object.defineProperty(prisma, "$transaction", { value: origTx, configurable: true });
    findMock.mock.restore();
    decMock.mock.restore();
    createIssMock.mock.restore();
    updMock.mock.restore();
    histMock.mock.restore();
  });

  it("listAllIssuances, listMyIssuances, getIssuanceById, and IssuingController work", async () => {
    const findManyMock = mock.method(
      issuingRepository,
      "findMany",
      async () => ({ items: [{ id: "i1" }], total: 1 }),
    );
    assert.equal((await issuingService.listAllIssuances({ page: 1, limit: 10 })).items.length, 1);
    assert.equal((await issuingService.listMyIssuances("u1", { page: 1, limit: 10 })).items.length, 1);
    findManyMock.mock.restore();

    const findMock = mock.method(issuingRepository, "findById", async () => null);
    await assert.rejects(
      () => issuingService.getIssuanceById("i1", { id: "u1", role: Role.STUDENT }),
      { statusCode: 404 },
    );
    findMock.mock.mockImplementation(async () => ({
      id: "i1",
      borrowRequest: { userId: "u2" },
    }));
    await assert.rejects(
      () => issuingService.getIssuanceById("i1", { id: "u1", role: Role.STUDENT }),
      { statusCode: 403, code: "FORBIDDEN" },
    );
    assert.equal((await issuingService.getIssuanceById("i1", { id: "s1", role: Role.STAFF })).id, "i1");
    findMock.mock.restore();

    const cMocks = [
      mock.method(issuingService, "issueEquipment", async () => ({ id: "i1" })),
      mock.method(issuingService, "listAllIssuances", async () => ({ items: [] })),
      mock.method(issuingService, "listMyIssuances", async () => ({ items: [] })),
      mock.method(issuingService, "getIssuanceById", async () => ({ id: "i1" })),
    ];
    const res = createMockRes();
    res.locals.validatedQuery = { page: 1, limit: 10 };
    const req = { user: { id: "u1" }, params: { id: "i1" }, body: {} };
    await issuingController.issueEquipment(req, res, () => {});
    assert.equal(res.statusCode, 201);
    await issuingController.listAllIssuances(req, res, () => {});
    await issuingController.listMyIssuances(req, res, () => {});
    await issuingController.getIssuanceById(req, res, () => {});
    assert.equal(res.statusCode, 200);
    cMocks.forEach((m) => m.mock.restore());
  });
});
