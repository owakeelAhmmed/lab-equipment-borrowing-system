import { apiFetch } from "@/lib/api-client";
import type { PaginatedResponse } from "@/types/dashboard";
import type {
  IssuanceRecord,
  IssueEquipmentPayload,
  ReturnEquipmentPayload,
  ReturnRecordItem,
} from "@/types/issuing-returns";

export function listIssuances(
  page = 1,
  limit = 10,
): Promise<PaginatedResponse<IssuanceRecord>> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  return apiFetch<PaginatedResponse<IssuanceRecord>>(
    `/api/issuing?${params.toString()}`,
  );
}

export function getIssuanceById(id: string): Promise<IssuanceRecord> {
  return apiFetch<IssuanceRecord>(`/api/issuing/${encodeURIComponent(id)}`);
}

export function issueEquipment(
  payload: IssueEquipmentPayload,
): Promise<IssuanceRecord> {
  return apiFetch<IssuanceRecord>("/api/issuing", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function listReturns(
  page = 1,
  limit = 10,
): Promise<PaginatedResponse<ReturnRecordItem>> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  return apiFetch<PaginatedResponse<ReturnRecordItem>>(
    `/api/returns?${params.toString()}`,
  );
}

export function getReturnById(id: string): Promise<ReturnRecordItem> {
  return apiFetch<ReturnRecordItem>(`/api/returns/${encodeURIComponent(id)}`);
}

export function returnEquipment(
  payload: ReturnEquipmentPayload,
): Promise<ReturnRecordItem> {
  return apiFetch<ReturnRecordItem>("/api/returns", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function markOverdueRequests(): Promise<{ markedCount?: number }> {
  return apiFetch<{ markedCount?: number }>("/api/returns/mark-overdue", {
    method: "POST",
  });
}
