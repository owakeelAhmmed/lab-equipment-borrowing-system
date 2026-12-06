import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { env } from "../config/env.js";
import { prisma } from "./prisma.js";

/**
 * Centralized Better Auth server configuration.
 *
 * Next steps before enabling auth flows:
 * 1. Set DATABASE_URL and BETTER_AUTH_SECRET in your .env file.
 * 2. Generate Better Auth Prisma models into apps/api/prisma/schema.prisma.
 * 3. Run Prisma migrations and regenerate Prisma Client.
 */
export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.FRONTEND_URL],
  emailAndPassword: {
    enabled: true,
  },
});
