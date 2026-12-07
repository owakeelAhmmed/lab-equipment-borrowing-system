import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/api-response.js";
import { issuingService } from "./issuing.service.js";
import type { IssueEquipmentInput } from "./issuing.validation.js";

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
}

export const issuingController = new IssuingController();
