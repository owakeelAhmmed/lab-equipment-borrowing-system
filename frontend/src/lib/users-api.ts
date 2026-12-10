import { apiFetch } from "@/lib/api-client";
import type { AuthenticatedUser, UserRole } from "@/types";

export interface CreateUserPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  department?: string | null;
  studentId?: string | null;
}

export interface UpdateUserPayload {
  role?: UserRole;
  isActive?: boolean;
  department?: string | null;
  studentId?: string | null;
}

export function listUsers(): Promise<AuthenticatedUser[]> {
  return apiFetch<AuthenticatedUser[]>("/api/users");
}

export function createUser(
  payload: CreateUserPayload,
): Promise<AuthenticatedUser> {
  return apiFetch<AuthenticatedUser>("/api/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateUser(
  id: string,
  payload: UpdateUserPayload,
): Promise<AuthenticatedUser> {
  return apiFetch<AuthenticatedUser>(`/api/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export interface ProfileUploadSignature {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
}

export function getProfileUploadSignature(): Promise<ProfileUploadSignature> {
  return apiFetch<ProfileUploadSignature>("/api/users/me/upload-signature", {
    method: "POST",
  });
}

export async function uploadProfileImageToCloudinary(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<{ secureUrl: string; publicId: string }> {
  const sig = await getProfileUploadSignature();

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", sig.apiKey);
  formData.append("timestamp", String(sig.timestamp));
  formData.append("signature", sig.signature);
  formData.append("folder", sig.folder);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(sig.cloudName)}/image/upload`;

  return new Promise((resolve, reject) => {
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
          resolve({ secureUrl: data.secure_url, publicId: data.public_id });
        } else {
          reject(new Error(data.error?.message || "Cloudinary upload failed."));
        }
      } catch {
        reject(new Error("Invalid response from Cloudinary."));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Network error while uploading profile image."));
    };

    xhr.send(formData);
  });
}
