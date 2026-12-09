import { apiFetch } from "@/lib/api-client";
import type {
  BorrowRequestDetail,
  BorrowRequestListItem,
  CreateBorrowRequestPayload,
  ListMyBorrowRequestsParams,
  ReviewBorrowRequestPayload,
} from "@/types/borrowing";
import type { PaginatedResponse } from "@/types/dashboard";

export function createBorrowRequest(
  payload: CreateBorrowRequestPayload,
): Promise<BorrowRequestListItem> {
  return apiFetch<BorrowRequestListItem>("/api/borrowing", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function listMyBorrowRequests(
  params: ListMyBorrowRequestsParams = {},
): Promise<PaginatedResponse<BorrowRequestListItem>> {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.equipmentId) query.set("equipmentId", params.equipmentId);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const qs = query.toString();
  return apiFetch<PaginatedResponse<BorrowRequestListItem>>(
    `/api/borrowing/my${qs ? `?${qs}` : ""}`,
  );
}

export function getBorrowRequestById(id: string): Promise<BorrowRequestDetail> {
  return apiFetch<BorrowRequestDetail>(
    `/api/borrowing/${encodeURIComponent(id)}`,
  );
}

export function cancelBorrowRequest(id: string): Promise<BorrowRequestListItem> {
  return apiFetch<BorrowRequestListItem>(
    `/api/borrowing/${encodeURIComponent(id)}/cancel`,
    {
      method: "PATCH",
    },
  );
}

export function listAllBorrowRequests(
  params: ListMyBorrowRequestsParams = {},
): Promise<PaginatedResponse<BorrowRequestListItem>> {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.equipmentId) query.set("equipmentId", params.equipmentId);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const qs = query.toString();
  return apiFetch<PaginatedResponse<BorrowRequestListItem>>(
    `/api/borrowing${qs ? `?${qs}` : ""}`,
  );
}

export function approveBorrowRequest(
  id: string,
  payload: ReviewBorrowRequestPayload = {},
): Promise<BorrowRequestListItem> {
  return apiFetch<BorrowRequestListItem>(
    `/api/borrowing/${encodeURIComponent(id)}/approve`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export function rejectBorrowRequest(
  id: string,
  payload: ReviewBorrowRequestPayload = {},
): Promise<BorrowRequestListItem> {
  return apiFetch<BorrowRequestListItem>(
    `/api/borrowing/${encodeURIComponent(id)}/reject`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}
