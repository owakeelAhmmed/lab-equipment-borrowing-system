import type { HealthCheckResponse } from "../types/api.js";
import { Router } from "express";
import { env } from "../config/env.js";
import { sendSuccess } from "../utils/api-response.js";

export const healthRouter = Router();

healthRouter.get("/", (_req, res) => {
  const payload: HealthCheckResponse = {
    status: "ok",
    service: "lab-equipment-borrowing-api",
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
  };

  sendSuccess(res, payload);
});
