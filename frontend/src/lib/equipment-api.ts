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

export interface SaveCategoryPayload {
  name: string;
  description?: string;
}

export function createCategory(
  payload: SaveCategoryPayload,
): Promise<EquipmentCategory> {
  return apiFetch<EquipmentCategory>("/api/categories", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateCategory(
  id: string,
  payload: Partial<SaveCategoryPayload>,
): Promise<EquipmentCategory> {
  return apiFetch<EquipmentCategory>(`/api/categories/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteCategory(id: string): Promise<{ id: string }> {
  return apiFetch<{ id: string }>(`/api/categories/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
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
  brand?: string | null;
  model?: string | null;
  serialNumber?: string | null;
  purchaseDate?: string | null;
  purchasePrice?: number | null;
  imageUrl?: string | null;
  imagePublicId?: string | null;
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

export interface CloudinaryUploadSignature {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
}

export function getCloudinaryUploadSignature(): Promise<CloudinaryUploadSignature> {
  return apiFetch<CloudinaryUploadSignature>("/api/equipment/upload-signature", {
    method: "POST",
  });
}

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
}

export async function uploadEquipmentImageToCloudinary(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<CloudinaryUploadResult> {
  const sig = await getCloudinaryUploadSignature();

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", sig.apiKey);
  formData.append("timestamp", String(sig.timestamp));
  formData.append("signature", sig.signature);
  formData.append("folder", sig.folder);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(sig.cloudName)}/image/upload`;

  return new Promise<CloudinaryUploadResult>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText) as {
          secure_url?: string;
          public_id?: string;
          error?: { message?: string };
        };
        if (xhr.status >= 200 && xhr.status < 300 && data.secure_url && data.public_id) {
          resolve({
            secureUrl: data.secure_url,
            publicId: data.public_id,
          });
        } else {
          reject(
            new Error(
              data.error?.message || "Cloudinary image upload failed."
            )
          );
        }
      } catch {
        reject(new Error("Invalid response from Cloudinary."));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Network error while uploading image to Cloudinary."));
    };

    xhr.send(formData);
  });
}
