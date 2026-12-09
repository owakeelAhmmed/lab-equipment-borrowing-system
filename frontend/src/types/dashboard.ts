import type { UserRole } from "./index";

export type BorrowRequestStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | "ISSUED"
  | "RETURNED"
  | "OVERDUE";

export interface StudentDashboardSummary {
  role: UserRole;
  myPending: number;
  myApproved: number;
  myIssued: number;
  myOverdue: number;
}

export interface StaffDashboardSummary {
  role: UserRole;
  totalEquipmentTypes: number;
  totalEquipmentUnits: number;
  availableEquipmentUnits: number;
  borrowedEquipmentUnits: number;
  pendingRequests: number;
  activeIssued: number;
  overdueBorrowings: number;
  totalRegisteredUsers: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface RecentActivityItem {
  id: string;
  borrowRequestId: string;
  action: string;
  note?: string | null;
  createdAt: string;
  actor?: {
    id: string;
    name: string;
    role: UserRole;
  } | null;
  borrowRequest: {
    id: string;
    status: BorrowRequestStatus;
    quantity: number;
    equipment: {
      id: string;
      name: string;
      code: string;
    };
  };
}

export interface BorrowingStatItem {
  status: BorrowRequestStatus;
  count: number;
}
