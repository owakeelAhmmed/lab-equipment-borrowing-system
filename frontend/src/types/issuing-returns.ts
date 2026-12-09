import type { ItemCondition } from "./borrowing";
import type { BorrowRequestStatus } from "./dashboard";

export interface IssueEquipmentPayload {
  borrowRequestId: string;
  dueAt: string;
  conditionOut?: ItemCondition;
  notes?: string;
}

export interface ReturnEquipmentPayload {
  borrowRequestId: string;
  conditionIn?: ItemCondition;
  notes?: string;
}

export interface RecordActorSummary {
  id: string;
  name: string;
  email: string;
}

export interface RecordBorrowRequestSummary {
  id: string;
  userId: string;
  equipmentId: string;
  quantity: number;
  purpose: string;
  requestedStart: string;
  requestedEnd: string;
  status: BorrowRequestStatus;
  user: RecordActorSummary;
  equipment: {
    id: string;
    name: string;
    code: string;
  };
}

export interface IssuanceRecord {
  id: string;
  borrowRequestId: string;
  issuedById: string;
  issuedAt: string;
  dueAt: string;
  conditionOut: ItemCondition;
  notes?: string | null;
  issuedBy: RecordActorSummary;
  borrowRequest: RecordBorrowRequestSummary;
}

export interface ReturnRecordItem {
  id: string;
  borrowRequestId: string;
  receivedById: string;
  returnedAt: string;
  conditionIn: ItemCondition;
  notes?: string | null;
  receivedBy: RecordActorSummary;
  borrowRequest: RecordBorrowRequestSummary;
}
