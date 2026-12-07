import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { AppError } from "../middleware/error-handler.js";

export function validateBody<T>(schema: ZodType<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(
        new AppError(
          "Request body validation failed.",
          400,
          "VALIDATION_ERROR",
          result.error.flatten(),
        ),
      );
      return;
    }

    req.body = result.data;
    next();
  };
}

export function validateQuery<T>(schema: ZodType<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      next(
        new AppError(
          "Query parameter validation failed.",
          400,
          "VALIDATION_ERROR",
          result.error.flatten(),
        ),
      );
      return;
    }

    res.locals.validatedQuery = result.data;
    next();
  };
}
