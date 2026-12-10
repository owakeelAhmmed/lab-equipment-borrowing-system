import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";
import type { Role } from "../generated/prisma/client.js";
import { auth } from "../lib/auth.js";
import { prisma } from "../lib/prisma.js";
import { AppError } from "./error-handler.js";

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session?.user?.id) {
      next(new AppError("Authentication required.", 401, "UNAUTHORIZED"));
      return;
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        studentId: true,
        department: true,
        isActive: true,
      },
    });

    if (!dbUser) {
      next(new AppError("User account not found.", 401, "UNAUTHORIZED"));
      return;
    }

    if (!dbUser.isActive) {
      next(
        new AppError(
          "Your account is inactive. Please contact an administrator.",
          403,
          "ACCOUNT_INACTIVE",
        ),
      );
      return;
    }

    req.user = dbUser;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError("Authentication required.", 401, "UNAUTHORIZED"));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          "You do not have permission to perform this action.",
          403,
          "FORBIDDEN",
        ),
      );
      return;
    }

    next();
  };
}
