import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { Prisma } from "../generated/prisma/client.js";
import type { ApiErrorResponse } from "../types/api.js";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(
    message: string,
    statusCode = 500,
    code = "INTERNAL_SERVER_ERROR",
    details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    const body: ApiErrorResponse = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    };
    res.status(err.statusCode).json(body);
    return;
  }

  if (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status?: number }).status === 400
  ) {
    const body: ApiErrorResponse = {
      success: false,
      error: {
        code: "INVALID_JSON",
        message: "Malformed JSON request payload.",
      },
    };
    res.status(400).json(body);
    return;
  }

  if (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === "P2002"
  ) {
    const body: ApiErrorResponse = {
      success: false,
      error: {
        code: "CONFLICT",
        message: "A record with this unique value already exists.",
      },
    };
    res.status(409).json(body);
    return;
  }

  console.error("[api] Unhandled error:", err);

  const body: ApiErrorResponse = {
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message:
        env.NODE_ENV === "production"
          ? "An unexpected error occurred."
          : err instanceof Error
            ? err.message
            : "An unexpected error occurred.",
    },
  };

  res.status(500).json(body);
}
