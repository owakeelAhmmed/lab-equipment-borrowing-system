import type { NextFunction, Request, Response } from "express";
import { AppError } from "../middleware/error-handler.js";

export type ValidatorFn<T> = (
  input: unknown,
) => { success: true; data: T } | { success: false; errors: unknown };

export function validateBody<T>(validator: ValidatorFn<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = validator(req.body);
    if (!result.success) {
      next(
        new AppError(
          "Request validation failed.",
          400,
          "VALIDATION_ERROR",
          result.errors,
        ),
      );
      return;
    }

    req.body = result.data;
    next();
  };
}
