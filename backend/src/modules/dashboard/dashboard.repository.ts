import { BorrowRequestStatus } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import type { DbClient } from "../../types/db.js";

export class DashboardRepository {
  async getStaffSummaryData(now: Date, db: DbClient = prisma) {
    const [
      equipmentAgg,
      pendingRequests,
      issuedRequests,
      overdueRequests,
      recentActivities,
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
      db.borrowingHistory.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: {
          actor: { select: { id: true, name: true, role: true } },
          borrowRequest: {
            select: {
              id: true,
              equipment: { select: { id: true, name: true, code: true } },
            },
          },
        },
      }),
    ]);

    return {
      equipmentAgg,
      pendingRequests,
      issuedRequests,
      overdueRequests,
      recentActivities,
    };
  }

  async getStudentSummaryData(userId: string, db: DbClient = prisma) {
    const [myPending, myApproved, myIssued, myOverdue, recentActivities] =
      await Promise.all([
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
        db.borrowingHistory.findMany({
          where: { borrowRequest: { userId } },
          take: 10,
          orderBy: { createdAt: "desc" },
          include: {
            actor: { select: { id: true, name: true, role: true } },
            borrowRequest: {
              select: {
                id: true,
                equipment: { select: { id: true, name: true, code: true } },
              },
            },
          },
        }),
      ]);

    return {
      myPending,
      myApproved,
      myIssued,
      myOverdue,
      recentActivities,
    };
  }
}

export const dashboardRepository = new DashboardRepository();
