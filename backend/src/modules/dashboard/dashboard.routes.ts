import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { validateQuery } from "../../validators/validate.js";
import { dashboardController } from "./dashboard.controller.js";
import { recentActivitiesQuerySchema } from "./dashboard.validation.js";

export const dashboardRouter = Router();

dashboardRouter.get("/summary", requireAuth, (req, res, next) =>
  dashboardController.getSummary(req, res, next),
);

dashboardRouter.get(
  "/recent-activities",
  requireAuth,
  validateQuery(recentActivitiesQuerySchema),
  (req, res, next) => dashboardController.getRecentActivities(req, res, next),
);

dashboardRouter.get("/equipment-status", requireAuth, (req, res, next) =>
  dashboardController.getEquipmentStatus(req, res, next),
);

dashboardRouter.get("/borrowing-statistics", requireAuth, (req, res, next) =>
  dashboardController.getBorrowingStatistics(req, res, next),
);
