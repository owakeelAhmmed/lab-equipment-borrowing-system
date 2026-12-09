import { apiFetch } from "@/lib/api-client";
import type {
  BorrowingStatItem,
  PaginatedResponse,
  RecentActivityItem,
  StaffDashboardSummary,
  StudentDashboardSummary,
} from "@/types/dashboard";

export function getStudentDashboardSummary(): Promise<StudentDashboardSummary> {
  return apiFetch<StudentDashboardSummary>("/api/dashboard/summary");
}

export function getStaffDashboardSummary(): Promise<StaffDashboardSummary> {
  return apiFetch<StaffDashboardSummary>("/api/dashboard/summary");
}

export function getRecentActivities(
  page = 1,
  limit = 6,
): Promise<PaginatedResponse<RecentActivityItem>> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  return apiFetch<PaginatedResponse<RecentActivityItem>>(
    `/api/dashboard/recent-activities?${params.toString()}`,
  );
}

export function getBorrowingStatistics(): Promise<BorrowingStatItem[]> {
  return apiFetch<BorrowingStatItem[]>("/api/dashboard/borrowing-statistics");
}
