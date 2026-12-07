import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/api-response.js";
import { issuingService } from "./issuing.service.js";
import type {
  IssueEquipmentInput,
  ListIssuanceQuery,
} from "./issuing.validation.js";

export class IssuingController {
  async issueEquipment(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const issuance = await issuingService.issueEquipment(
        req.user!.id,
        req.body as IssueEquipmentInput,
      );
      sendSuccess(res, issuance, 201, "Equipment issued successfully.");
    } catch (error) {
      next(error);
    }
  }

  async listAllIssuances(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const query = res.locals.validatedQuery as ListIssuanceQuery;
      const result = await issuingService.listAllIssuances(query);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  async listMyIssuances(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const query = res.locals.validatedQuery as ListIssuanceQuery;
      const result = await issuingService.listMyIssuances(req.user!.id, query);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  async getIssuanceById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const issuance = await issuingService.getIssuanceById(
        String(req.params.id),
        req.user!,
      );
      sendSuccess(res, issuance);
    } catch (error) {
      next(error);
    }
  }
}

export const issuingController = new IssuingController();
