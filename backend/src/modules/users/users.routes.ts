import { Router } from "express";
import { Role } from "../../generated/prisma/client.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validateBody } from "../../validators/validate.js";
import { usersController } from "./users.controller.js";
import {
  createUserSchema,
  updateOwnProfileSchema,
  updateUserSchema,
} from "./users.validation.js";

export const usersRouter = Router();

usersRouter.post(
  "/",
  requireAuth,
  requireRole(Role.ADMIN),
  validateBody(createUserSchema),
  (req, res, next) => usersController.createUser(req, res, next),
);

usersRouter.get("/me", requireAuth, (req, res) =>
  usersController.getMe(req, res),
);

usersRouter.post("/me/upload-signature", requireAuth, (req, res, next) =>
  usersController.getUploadSignature(req, res, next),
);

usersRouter.patch(
  "/me",
  requireAuth,
  validateBody(updateOwnProfileSchema),
  (req, res, next) => usersController.updateMe(req, res, next),
);

usersRouter.post(
  "/",
  requireAuth,
  requireRole(Role.ADMIN),
  validateBody(createUserSchema),
  (req, res, next) => usersController.createUser(req, res, next),
);

usersRouter.get(
  "/",
  requireAuth,
  requireRole(Role.ADMIN, Role.STAFF),
  (req, res, next) => usersController.listUsers(req, res, next),
);

usersRouter.post(
  "/",
  requireAuth,
  requireRole(Role.ADMIN),
  validateBody(createUserSchema),
  (req, res, next) => usersController.createUser(req, res, next),
);

usersRouter.get("/:id", requireAuth, (req, res, next) =>
  usersController.getUserById(req, res, next),
);

usersRouter.patch(
  "/:id",
  requireAuth,
  requireRole(Role.ADMIN),
  validateBody(updateUserSchema),
  (req, res, next) => usersController.updateUser(req, res, next),
);
