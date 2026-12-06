import type { ApiResponse } from "@/types";
import { publicEnv } from "./env";

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(
    message: string,
    status: number,
    code = "API_ERROR",
    details?: unknown,
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const url = `${publicEnv.apiBaseUrl}${path.startsWith("/") ? path : `/${path}`}`;

  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });

  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    if (!response.ok) {
      throw new ApiClientError(
        `Request failed with status ${response.status}`,
        response.status,
      );
    }
    throw new ApiClientError("Invalid JSON response from server", response.status);
  }

  if (!response.ok || !payload.success) {
    const err = !payload.success ? payload.error : undefined;
    throw new ApiClientError(
      err?.message || `Request failed with status ${response.status}`,
      response.status,
      err?.code || "API_ERROR",
      err?.details,
    );
  }

  return payload.data;
}
