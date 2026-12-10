import { Router } from "express";
import { Role } from "../../generated/prisma/client.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validateBody, validateQuery } from "../../validators/validate.js";
import { equipmentController } from "./equipment.controller.js";
import {
  createEquipmentSchema,
  listEquipmentQuerySchema,
  updateEquipmentSchema,
} from "./equipment.validation.js";

export const equipmentRouter = Router();

equipmentRouter.get(
  "/",
  requireAuth,
  validateQuery(listEquipmentQuerySchema),
  (req, res, next) => equipmentController.listEquipment(req, res, next),
);

equipmentRouter.get("/:id", requireAuth, (req, res, next) =>
  equipmentController.getEquipmentById(req, res, next),
);

equipmentRouter.post(
  "/upload-signature",
  requireAuth,
  requireRole(Role.STAFF, Role.ADMIN),
  (req, res, next) => equipmentController.getUploadSignature(req, res, next),
);

equipmentRouter.post(
  "/",
  requireAuth,
  requireRole(Role.STAFF, Role.ADMIN),
  validateBody(createEquipmentSchema),
  (req, res, next) => equipmentController.createEquipment(req, res, next),
);

equipmentRouter.patch(
  "/:id",
  requireAuth,
  requireRole(Role.STAFF, Role.ADMIN),
  validateBody(updateEquipmentSchema),
  (req, res, next) => equipmentController.updateEquipment(req, res, next),
);

equipmentRouter.delete(
  "/:id",
  requireAuth,
  requireRole(Role.STAFF, Role.ADMIN),
  (req, res, next) => equipmentController.deleteEquipment(req, res, next),
);
