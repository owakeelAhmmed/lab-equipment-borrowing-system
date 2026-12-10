import { apiFetch } from "@/lib/api-client";
import type { PaginatedResponse } from "@/types/dashboard";
import type {
  EquipmentCategory,
  EquipmentItem,
  EquipmentListParams,
} from "@/types/equipment";

export function listCategories(): Promise<EquipmentCategory[]> {
  return apiFetch<EquipmentCategory[]>("/api/categories");
}

export function listEquipment(
  params: EquipmentListParams = {},
): Promise<PaginatedResponse<EquipmentItem>> {
  const query = new URLSearchParams();

  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.categoryId) query.set("categoryId", params.categoryId);
  if (params.status) query.set("status", params.status);
  if (params.availableOnly) query.set("availableOnly", "true");
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.sortBy) query.set("sortBy", params.sortBy);
  if (params.sortOrder) query.set("sortOrder", params.sortOrder);

  const qs = query.toString();
  return apiFetch<PaginatedResponse<EquipmentItem>>(
    `/api/equipment${qs ? `?${qs}` : ""}`,
  );
}

export function getEquipmentById(id: string): Promise<EquipmentItem> {
  return apiFetch<EquipmentItem>(`/api/equipment/${encodeURIComponent(id)}`);
}

export interface SaveEquipmentPayload {
  name: string;
  code: string;
  categoryId: string;
  totalQuantity: number;
  availableQuantity?: number;
  status?: "AVAILABLE" | "MAINTENANCE" | "RETIRED";
  location?: string;
  imageUrl?: string | null;
  description?: string;
}

export function createEquipment(
  payload: SaveEquipmentPayload,
): Promise<EquipmentItem> {
  return apiFetch<EquipmentItem>("/api/equipment", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateEquipment(
  id: string,
  payload: Partial<SaveEquipmentPayload>,
): Promise<EquipmentItem> {
  return apiFetch<EquipmentItem>(`/api/equipment/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteEquipment(id: string): Promise<{ id: string }> {
  return apiFetch<{ id: string }>(`/api/equipment/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
