import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import {
  BorrowRequestStatus,
  EquipmentStatus,
  Role,
} from "../../dist/generated/prisma/client.js";
import { dashboardController } from "../../dist/modules/dashboard/dashboard.controller.js";
import { dashboardRepository } from "../../dist/modules/dashboard/dashboard.repository.js";
import { dashboardService } from "../../dist/modules/dashboard/dashboard.service.js";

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

describe("Dashboard Module Unit Tests", () => {
  it("getSummary handles STAFF and STUDENT roles", async () => {
    const staffMock = mock.method(
      dashboardRepository,
      "getStaffSummaryData",
      async () => ({
        equipmentAgg: {
          _count: { id: 0 },
          _sum: { totalQuantity: null, availableQuantity: null },
        },
        pendingRequests: 0,
        issuedRequests: 0,
        overdueRequests: 0,
        totalUsers: 0,
      }),
    );

    const staffSummary = await dashboardService.getSummary({
      id: "s1",
      role: Role.STAFF,
    });
    assert.equal(staffSummary.totalEquipmentUnits, 0);
    staffMock.mock.restore();

    const stuMock = mock.method(
      dashboardRepository,
      "getStudentSummaryData",
      async () => ({
        myPending: 2,
        myApproved: 1,
        myIssued: 0,
        myOverdue: 0,
      }),
    );
    const stuSummary = await dashboardService.getSummary({
      id: "u1",
      role: Role.STUDENT,
    });
    assert.equal(stuSummary.myPending, 2);
    stuMock.mock.restore();
  });

  it("getRecentActivities, getEquipmentStatus, getBorrowingStatistics, and Controller work", async () => {
    const actMock = mock.method(
      dashboardRepository,
      "getRecentActivities",
      async () => ({ items: [], total: 0 }),
    );
    await dashboardService.getRecentActivities(
      { id: "stu1", role: Role.STUDENT },
      { page: 1, limit: 10 },
    );
    actMock.mock.restore();

    const eqMock = mock.method(
      dashboardRepository,
      "getEquipmentStatusBreakdown",
      async () => [
        {
          status: EquipmentStatus.AVAILABLE,
          _count: { id: 2 },
          _sum: { totalQuantity: 5, availableQuantity: 3 },
        },
      ],
    );
    const eqRes = await dashboardService.getEquipmentStatus();
    assert.equal(eqRes[0].equipmentCount, 2);
    eqMock.mock.restore();

    const statMock = mock.method(
      dashboardRepository,
      "getBorrowingStatistics",
      async () => [{ status: BorrowRequestStatus.PENDING, _count: { id: 4 } }],
    );
    const statRes = await dashboardService.getBorrowingStatistics({
      id: "s1",
      role: Role.STAFF,
    });
    assert.equal(statRes[0].count, 4);
    statMock.mock.restore();

    const cMocks = [
      mock.method(dashboardService, "getSummary", async () => ({ role: Role.STAFF })),
      mock.method(dashboardService, "getRecentActivities", async () => ({ items: [] })),
      mock.method(dashboardService, "getEquipmentStatus", async () => []),
      mock.method(dashboardService, "getBorrowingStatistics", async () => []),
    ];
    const res = createMockRes();
    res.locals.validatedQuery = { page: 1, limit: 10 };
    const req = { user: { id: "s1", role: Role.STAFF } };
    await dashboardController.getSummary(req, res, () => {});
    await dashboardController.getRecentActivities(req, res, () => {});
    await dashboardController.getEquipmentStatus(req, res, () => {});
    await dashboardController.getBorrowingStatistics(req, res, () => {});
    assert.equal(res.statusCode, 200);
    cMocks.forEach((m) => m.mock.restore());
  });
});
