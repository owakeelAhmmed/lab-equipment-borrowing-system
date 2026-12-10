import "dotenv/config";
import { Role } from "../generated/prisma/client.js";
import { auth } from "../lib/auth.js";
import { prisma } from "../lib/prisma.js";

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "System Administrator";

  if (!email || !password) {
    console.error(
      "Error: ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required.",
    );
    process.exit(1);
  }

  if (password.length < 8) {
    console.error("Error: ADMIN_PASSWORD must be at least 8 characters.");
    process.exit(1);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.error(
      `Refusing to overwrite existing account for ${email} (current role: ${existing.role}).`,
    );
    process.exit(1);
  }

  const created = await auth.api.signUpEmail({
    body: { name, email, password },
  });

  if (!created?.user?.id) {
    console.error("Failed to create admin user via Better Auth.");
    process.exit(1);
  }

  await prisma.user.update({
    where: { id: created.user.id },
    data: { role: Role.ADMIN, emailVerified: true },
  });

  console.log(`Admin account bootstrapped successfully for ${email}.`);
}

main()
  .catch((err) => {
    console.error("Admin bootstrap failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
