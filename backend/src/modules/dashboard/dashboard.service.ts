import { Role } from "../../generated/prisma/client.js";
import type { AuthenticatedUser } from "../../types/express.js";
import { dashboardRepository } from "./dashboard.repository.js";
import type { RecentActivitiesQuery } from "./dashboard.validation.js";

export class DashboardService {
  async getSummary(user: AuthenticatedUser) {
    const isStaffOrAdmin =
      user.role === Role.STAFF || user.role === Role.ADMIN;

    if (isStaffOrAdmin) {
      const data = await dashboardRepository.getStaffSummaryData(new Date());
      const totalUnits = data.equipmentAgg._sum.totalQuantity ?? 0;
      const availableUnits = data.equipmentAgg._sum.availableQuantity ?? 0;

      return {
        role: user.role,
        totalEquipmentTypes: data.equipmentAgg._count.id,
        totalEquipmentUnits: totalUnits,
        availableEquipmentUnits: availableUnits,
        borrowedEquipmentUnits: Math.max(0, totalUnits - availableUnits),
        pendingRequests: data.pendingRequests,
        activeIssued: data.issuedRequests,
        overdueBorrowings: data.overdueRequests,
        totalRegisteredUsers: data.totalUsers,
      };
    }

    const data = await dashboardRepository.getStudentSummaryData(user.id);
    return {
      role: user.role,
      ...data,
    };
  }

  async getRecentActivities(
    user: AuthenticatedUser,
    query: RecentActivitiesQuery,
  ) {
    const isStaffOrAdmin =
      user.role === Role.STAFF || user.role === Role.ADMIN;
    const { items, total } = await dashboardRepository.getRecentActivities(
      query,
      isStaffOrAdmin ? undefined : user.id,
    );

    return {
      items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async getEquipmentStatus() {
    const rows = await dashboardRepository.getEquipmentStatusBreakdown();
    return rows.map((row) => ({
      status: row.status,
      equipmentCount: row._count.id,
      totalQuantity: row._sum.totalQuantity ?? 0,
      availableQuantity: row._sum.availableQuantity ?? 0,
    }));
  }

  async getBorrowingStatistics(user: AuthenticatedUser) {
    const isStaffOrAdmin =
      user.role === Role.STAFF || user.role === Role.ADMIN;
    const rows = await dashboardRepository.getBorrowingStatistics(
      isStaffOrAdmin ? undefined : user.id,
    );

    return rows.map((row) => ({
      status: row.status,
      count: row._count.id,
    }));
  }
}

export const dashboardService = new DashboardService();
