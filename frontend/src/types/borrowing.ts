import type { BorrowRequestStatus } from "./dashboard";
import type { UserRole } from "./index";

export type ItemCondition = "GOOD" | "DAMAGED" | "LOST";

export interface CreateBorrowRequestPayload {
  equipmentId: string;
  quantity: number;
  purpose: string;
  requestedStart: string;
  requestedEnd: string;
}

export interface ListMyBorrowRequestsParams {
  status?: BorrowRequestStatus;
  search?: string;
  equipmentId?: string;
  page?: number;
  limit?: number;
}

export interface BorrowRequestEquipmentSummary {
  id: string;
  name: string;
  code: string;
  location?: string | null;
  category?: {
    id: string;
    name: string;
  };
}

export interface BorrowRequestIssuance {
  id: string;
  issuedAt: string;
  dueAt: string;
  conditionOut: ItemCondition;
  notes?: string | null;
}

export interface BorrowRequestReturnRecord {
  id: string;
  returnedAt: string;
  conditionIn: ItemCondition;
  notes?: string | null;
}

export interface BorrowingHistoryEntry {
  id: string;
  borrowRequestId: string;
  fromStatus: BorrowRequestStatus | null;
  toStatus: BorrowRequestStatus;
  note?: string | null;
  createdAt: string;
  actor?: {
    id: string;
    name: string;
    role: UserRole;
  } | null;
}

export interface BorrowRequestRequester {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface ReviewBorrowRequestPayload {
  note?: string;
}

export interface BorrowRequestListItem {
  id: string;
  userId: string;
  equipmentId: string;
  quantity: number;
  purpose: string;
  requestedStart: string;
  requestedEnd: string;
  status: BorrowRequestStatus;
  reviewedAt?: string | null;
  reviewNote?: string | null;
  createdAt: string;
  updatedAt: string;
  user?: BorrowRequestRequester;
  equipment: BorrowRequestEquipmentSummary;
  issuance?: BorrowRequestIssuance | null;
  returnRecord?: BorrowRequestReturnRecord | null;
}

export interface BorrowRequestDetail extends BorrowRequestListItem {
  reviewedBy?: {
    id: string;
    name: string;
    email: string;
  } | null;
  history: BorrowingHistoryEntry[];
}
