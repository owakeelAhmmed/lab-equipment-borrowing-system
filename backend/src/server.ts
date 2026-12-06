import { app } from "./app.js";
import { env, validateRuntimeEnv } from "./config/env.js";
import { prisma } from "./lib/prisma.js";

validateRuntimeEnv();

const server = app.listen(env.PORT, () => {
  console.log(
    `[api] Server listening on http://localhost:${env.PORT} (${env.NODE_ENV})`,
  );
  console.log(
    `[api] Health check available at http://localhost:${env.PORT}/api/health`,
  );
});

async function shutdown(signal: string): Promise<void> {
  console.log(`[api] Received ${signal}, shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect().catch(() => undefined);
    process.exit(0);
  });
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
