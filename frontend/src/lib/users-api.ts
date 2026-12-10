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
