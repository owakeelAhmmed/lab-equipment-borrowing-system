import { BorrowRequestStatus } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import type { DbClient } from "../../types/db.js";
import type { RecentActivitiesQuery } from "./dashboard.validation.js";

export class DashboardRepository {
  async getStaffSummaryData(now: Date, db: DbClient = prisma) {
    const [
      equipmentAgg,
      pendingRequests,
      issuedRequests,
      overdueRequests,
      totalUsers,
    ] = await Promise.all([
      db.equipment.aggregate({
        _count: { id: true },
        _sum: { totalQuantity: true, availableQuantity: true },
      }),
      db.borrowRequest.count({
        where: { status: BorrowRequestStatus.PENDING },
      }),
      db.borrowRequest.count({
        where: { status: BorrowRequestStatus.ISSUED },
      }),
      db.borrowRequest.count({
        where: {
          OR: [
            { status: BorrowRequestStatus.OVERDUE },
            {
              status: BorrowRequestStatus.ISSUED,
              issuance: { dueAt: { lt: now } },
            },
          ],
        },
      }),
      db.user.count(),
    ]);

    return {
      equipmentAgg,
      pendingRequests,
      issuedRequests,
      overdueRequests,
      totalUsers,
    };
  }

  async getStudentSummaryData(userId: string, db: DbClient = prisma) {
    const [myPending, myApproved, myIssued, myOverdue] = await Promise.all([
      db.borrowRequest.count({
        where: { userId, status: BorrowRequestStatus.PENDING },
      }),
      db.borrowRequest.count({
        where: { userId, status: BorrowRequestStatus.APPROVED },
      }),
      db.borrowRequest.count({
        where: { userId, status: BorrowRequestStatus.ISSUED },
      }),
      db.borrowRequest.count({
        where: { userId, status: BorrowRequestStatus.OVERDUE },
      }),
    ]);

    return { myPending, myApproved, myIssued, myOverdue };
  }

  async getRecentActivities(
    query: RecentActivitiesQuery,
    userId?: string,
    db: DbClient = prisma,
  ) {
    const where = userId ? { borrowRequest: { userId } } : {};

    const [items, total] = await Promise.all([
      db.borrowingHistory.findMany({
        where,
        take: query.limit,
        skip: (query.page - 1) * query.limit,
        orderBy: { createdAt: "desc" },
        include: {
          actor: { select: { id: true, name: true, role: true } },
          borrowRequest: {
            select: {
              id: true,
              status: true,
              quantity: true,
              equipment: { select: { id: true, name: true, code: true } },
            },
          },
        },
      }),
      db.borrowingHistory.count({ where }),
    ]);

    return { items, total };
  }

  async getEquipmentStatusBreakdown(db: DbClient = prisma) {
    return db.equipment.groupBy({
      by: ["status"],
      _count: { id: true },
      _sum: { totalQuantity: true, availableQuantity: true },
    });
  }

  async getBorrowingStatistics(userId?: string, db: DbClient = prisma) {
    return db.borrowRequest.groupBy({
      by: ["status"],
      where: userId ? { userId } : {},
      _count: { id: true },
    });
  }
}

export const dashboardRepository = new DashboardRepository();
