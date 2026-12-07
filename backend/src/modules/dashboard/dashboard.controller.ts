import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/api-response.js";
import { dashboardService } from "./dashboard.service.js";
import type { RecentActivitiesQuery } from "./dashboard.validation.js";

export class DashboardController {
  async getSummary(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const summary = await dashboardService.getSummary(req.user!);
      sendSuccess(res, summary);
    } catch (error) {
      next(error);
    }
  }

  async getRecentActivities(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const query = res.locals.validatedQuery as RecentActivitiesQuery;
      const result = await dashboardService.getRecentActivities(
        req.user!,
        query,
      );
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  async getEquipmentStatus(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const result = await dashboardService.getEquipmentStatus();
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  async getBorrowingStatistics(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const result = await dashboardService.getBorrowingStatistics(req.user!);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }
}

export const dashboardController = new DashboardController();
