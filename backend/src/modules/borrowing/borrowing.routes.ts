import { Router } from "express";
import { Role } from "../../generated/prisma/client.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validateBody, validateQuery } from "../../validators/validate.js";
import { borrowingController } from "./borrowing.controller.js";
import {
  createBorrowRequestSchema,
  listBorrowQuerySchema,
  reviewBorrowRequestSchema,
} from "./borrowing.validation.js";

export const borrowingRouter = Router();

borrowingRouter.post(
  "/",
  requireAuth,
  validateBody(createBorrowRequestSchema),
  (req, res, next) => borrowingController.submitRequest(req, res, next),
);

borrowingRouter.get(
  "/my",
  requireAuth,
  validateQuery(listBorrowQuerySchema),
  (req, res, next) => borrowingController.listMyRequests(req, res, next),
);

borrowingRouter.get(
  "/",
  requireAuth,
  requireRole(Role.STAFF, Role.ADMIN),
  validateQuery(listBorrowQuerySchema),
  (req, res, next) => borrowingController.listAllRequests(req, res, next),
);

borrowingRouter.get("/:id", requireAuth, (req, res, next) =>
  borrowingController.getRequestDetails(req, res, next),
);

borrowingRouter.patch(
  "/:id/approve",
  requireAuth,
  requireRole(Role.STAFF, Role.ADMIN),
  validateBody(reviewBorrowRequestSchema),
  (req, res, next) => borrowingController.approveRequest(req, res, next),
);

borrowingRouter.patch(
  "/:id/reject",
  requireAuth,
  requireRole(Role.STAFF, Role.ADMIN),
  validateBody(reviewBorrowRequestSchema),
  (req, res, next) => borrowingController.rejectRequest(req, res, next),
);

borrowingRouter.patch("/:id/cancel", requireAuth, (req, res, next) =>
  borrowingController.cancelRequest(req, res, next),
);
