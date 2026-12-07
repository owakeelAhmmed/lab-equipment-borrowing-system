import { Router } from "express";
import { Role } from "../../generated/prisma/client.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validateBody, validateQuery } from "../../validators/validate.js";
import { returnsController } from "./returns.controller.js";
import {
  listReturnsQuerySchema,
  returnEquipmentSchema,
} from "./returns.validation.js";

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

returnsRouter.get(
  "/my",
  requireAuth,
  validateQuery(listReturnsQuerySchema),
  (req, res, next) => returnsController.listMyReturns(req, res, next),
);

returnsRouter.get(
  "/",
  requireAuth,
  requireRole(Role.STAFF, Role.ADMIN),
  validateQuery(listReturnsQuerySchema),
  (req, res, next) => returnsController.listAllReturns(req, res, next),
);

returnsRouter.get("/:id", requireAuth, (req, res, next) =>
  returnsController.getReturnById(req, res, next),
);
