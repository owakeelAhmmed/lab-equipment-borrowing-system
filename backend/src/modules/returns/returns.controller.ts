import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/api-response.js";
import { returnsService } from "./returns.service.js";
import type {
  ListReturnsQuery,
  ReturnEquipmentInput,
} from "./returns.validation.js";

export class ReturnsController {
  async recordReturn(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const result = await returnsService.recordReturn(
        req.user!.id,
        req.body as ReturnEquipmentInput,
      );
      sendSuccess(res, result, 201, "Equipment return recorded.");
    } catch (error) {
      next(error);
    }
  }

  async listAllReturns(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const query = res.locals.validatedQuery as ListReturnsQuery;
      const result = await returnsService.listAllReturns(query);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  async listMyReturns(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const query = res.locals.validatedQuery as ListReturnsQuery;
      const result = await returnsService.listMyReturns(req.user!.id, query);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  async getReturnById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const record = await returnsService.getReturnById(
        String(req.params.id),
        req.user!,
      );
      sendSuccess(res, record);
    } catch (error) {
      next(error);
    }
  }

  async markOverdue(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const result = await returnsService.markOverdue(req.user!.id);
      const message =
        result.updatedCount === 0
          ? "No overdue borrowings found."
          : "Overdue borrowings updated.";
      sendSuccess(res, result, 200, message);
    } catch (error) {
      next(error);
    }
  }
}

export const returnsController = new ReturnsController();
