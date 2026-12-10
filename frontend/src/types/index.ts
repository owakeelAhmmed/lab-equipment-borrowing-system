export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export type UserRole = "STUDENT" | "STAFF" | "ADMIN";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  image?: string | null;
  imagePublicId?: string | null;
  studentId?: string | null;
  department?: string | null;
  isActive: boolean;
}

export interface HealthCheckResponse {
  status: "ok";
  service: string;
  environment: string;
  timestamp: string;
  uptimeSeconds: number;
}
