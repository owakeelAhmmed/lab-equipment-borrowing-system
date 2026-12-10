import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

function parsePort(value: string | undefined, fallback: number): number {
  if (!value) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed) || parsed <= 0 || parsed > 65535) {
    throw new Error(`Invalid PORT value: "${value}"`);
  }

  return parsed;
}

const nodeEnv = process.env.NODE_ENV ?? "development";
const port = parsePort(process.env.PORT, 5000);

export const env = {
  NODE_ENV: nodeEnv,
  PORT: port,
  FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:3000",
  DATABASE_URL: process.env.DATABASE_URL || undefined,
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET || undefined,
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || `http://localhost:${port}`,
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || undefined,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || undefined,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || undefined,
} as const;

export function validateRuntimeEnv(): void {
  const missing: string[] = [];

  if (!env.DATABASE_URL) {
    missing.push("DATABASE_URL");
  }

  if (!env.BETTER_AUTH_SECRET) {
    missing.push("BETTER_AUTH_SECRET");
  }

  if (missing.length === 0) {
    return;
  }

  const message = `Missing environment variable(s): ${missing.join(", ")}. Copy backend/.env.example to backend/.env and configure them before using database or authentication endpoints.`;

  if (env.NODE_ENV === "production") {
    throw new Error(message);
  }

  console.warn(`[env] Warning: ${message}`);
}
