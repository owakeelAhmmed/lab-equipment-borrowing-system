import { Router } from "express";
import { Role } from "../../generated/prisma/client.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validateBody, validateQuery } from "../../validators/validate.js";
import { issuingController } from "./issuing.controller.js";
import {
  issueEquipmentSchema,
  listIssuanceQuerySchema,
} from "./issuing.validation.js";

export const issuingRouter = Router();

issuingRouter.post(
  "/",
  requireAuth,
  requireRole(Role.STAFF, Role.ADMIN),
  validateBody(issueEquipmentSchema),
  (req, res, next) => issuingController.issueEquipment(req, res, next),
);

issuingRouter.get(
  "/my",
  requireAuth,
  validateQuery(listIssuanceQuerySchema),
  (req, res, next) => issuingController.listMyIssuances(req, res, next),
);

issuingRouter.get(
  "/",
  requireAuth,
  requireRole(Role.STAFF, Role.ADMIN),
  validateQuery(listIssuanceQuerySchema),
  (req, res, next) => issuingController.listAllIssuances(req, res, next),
);

issuingRouter.get("/:id", requireAuth, (req, res, next) =>
  issuingController.getIssuanceById(req, res, next),
);
