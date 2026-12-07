import { Router } from "express";
import { Role } from "../../generated/prisma/client.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validateBody } from "../../validators/validate.js";
import { returnsController } from "./returns.controller.js";
import { returnEquipmentSchema } from "./returns.validation.js";

export const returnsRouter = Router();

returnsRouter.post(
  "/",
  requireAuth,
  requireRole(Role.STAFF, Role.ADMIN),
  validateBody(returnEquipmentSchema),
  (req, res, next) => returnsController.recordReturn(req, res, next),
);

returnsRouter.post(
  "/mark-overdue",
  requireAuth,
  requireRole(Role.STAFF, Role.ADMIN),
  (req, res, next) => returnsController.markOverdue(req, res, next),
);
