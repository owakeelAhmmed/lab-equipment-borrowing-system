import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/api-response.js";
import { borrowingService } from "./borrowing.service.js";
import type {
  CreateBorrowRequestInput,
  ListBorrowQuery,
  ReviewBorrowRequestInput,
} from "./borrowing.validation.js";

export class BorrowingController {
  async submitRequest(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const created = await borrowingService.submitRequest(
        req.user!.id,
        req.body as CreateBorrowRequestInput,
      );
      sendSuccess(res, created, 201, "Borrowing request submitted.");
    } catch (error) {
      next(error);
    }
  }

  async listMyRequests(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {

      const query = res.locals.validatedQuery as ListBorrowQuery;
      const result = await borrowingService.listMyRequests(req.user!.id, query);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  async listAllRequests(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const query = res.locals.validatedQuery as ListBorrowQuery;
      const result = await borrowingService.listAllRequests(query);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  async getRequestDetails(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const request = await borrowingService.getRequestDetails(
        String(req.params.id),
        req.user!,
      );
      sendSuccess(res, request);
    } catch (error) {
      next(error);
    }
  }

  async approveRequest(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { note } = req.body as ReviewBorrowRequestInput;
      const updated = await borrowingService.approveRequest(
        String(req.params.id),
        req.user!.id,
        note,
      );
      sendSuccess(res, updated, 200, "Borrowing request approved.");
    } catch (error) {
      next(error);
    }
  }

  async rejectRequest(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { note } = req.body as ReviewBorrowRequestInput;
      const updated = await borrowingService.rejectRequest(
        String(req.params.id),
        req.user!.id,
        note,
      );
      sendSuccess(res, updated, 200, "Borrowing request rejected.");
    } catch (error) {
      next(error);
    }
  }

  async cancelRequest(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      
      const updated = await borrowingService.cancelRequest(
        String(req.params.id),
        req.user!.id,
      );
      sendSuccess(res, updated, 200, "Borrowing request cancelled.");
    } catch (error) {
      next(error);
    }
  }
}

export const borrowingController = new BorrowingController();
