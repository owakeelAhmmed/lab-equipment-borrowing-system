import { Router } from "express";
import { Role } from "../../generated/prisma/client.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validateBody } from "../../validators/validate.js";
import { equipmentController } from "./equipment.controller.js";
import {
  createCategorySchema,
  updateCategorySchema,
} from "./equipment.validation.js";

export const categoriesRouter = Router();

categoriesRouter.get("/", requireAuth, (req, res, next) =>
  equipmentController.listCategories(req, res, next),
);

categoriesRouter.get("/:id", requireAuth, (req, res, next) =>
  equipmentController.getCategoryById(req, res, next),
);

categoriesRouter.post(
  "/",
  requireAuth,
  requireRole(Role.STAFF, Role.ADMIN),
  validateBody(createCategorySchema),
  (req, res, next) => equipmentController.createCategory(req, res, next),
);

categoriesRouter.patch(
  "/:id",
  requireAuth,
  requireRole(Role.STAFF, Role.ADMIN),
  validateBody(updateCategorySchema),
  (req, res, next) => equipmentController.updateCategory(req, res, next),
);

categoriesRouter.delete(
  "/:id",
  requireAuth,
  requireRole(Role.STAFF, Role.ADMIN),
  (req, res, next) => equipmentController.deleteCategory(req, res, next),
);
