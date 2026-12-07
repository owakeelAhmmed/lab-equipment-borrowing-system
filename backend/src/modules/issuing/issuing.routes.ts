import { Router } from "express";
import { Role } from "../../generated/prisma/client.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validateBody } from "../../validators/validate.js";
import { issuingController } from "./issuing.controller.js";
import { issueEquipmentSchema } from "./issuing.validation.js";

export const issuingRouter = Router();

issuingRouter.post(
  "/",
  requireAuth,
  requireRole(Role.STAFF, Role.ADMIN),
  validateBody(issueEquipmentSchema),
  (req, res, next) => issuingController.issueEquipment(req, res, next),
);
