import { Role } from "../../generated/prisma/client.js";
import type { AuthenticatedUser } from "../../types/express.js";
import { dashboardRepository } from "./dashboard.repository.js";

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
        recentActivities: data.recentActivities,
      };
    }

    const data = await dashboardRepository.getStudentSummaryData(user.id);
    return {
      role: user.role,
      ...data,
    };
  }
}

export const dashboardService = new DashboardService();
