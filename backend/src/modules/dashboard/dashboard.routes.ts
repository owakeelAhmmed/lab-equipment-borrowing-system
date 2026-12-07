import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { dashboardController } from "./dashboard.controller.js";

export const dashboardRouter = Router();

dashboardRouter.get("/summary", requireAuth, (req, res, next) =>
  dashboardController.getSummary(req, res, next),
);
