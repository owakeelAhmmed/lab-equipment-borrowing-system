import { Role } from "../../generated/prisma/client.js";
import { auth } from "../../lib/auth.js";
import {
  deleteCloudinaryImage,
  generateProfileUploadSignature,
  isCloudinaryConfigured,
} from "../../lib/cloudinary.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../middleware/error-handler.js";
import type { AuthenticatedUser } from "../../types/express.js";
import { usersRepository } from "./users.repository.js";
import type {
  CreateUserInput,
  UpdateOwnProfileInput,
  UpdateUserInput,
} from "./users.validation.js";

export class UsersService {
  async listUsers() {
    return usersRepository.findAll();
  }

  async createUser(data: CreateUserInput) {
    const existing = await prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existing) {
      throw new AppError(
        "An account with this email already exists.",
        409,
        "CONFLICT",
      );
    }

    const created = await auth.api.signUpEmail({
      body: {
        name: data.name,
        email: data.email,
        password: data.password,
      },
    });

    if (!created?.user?.id) {
      throw new AppError("Failed to create user.", 500, "USER_CREATE_FAILED");
    }

    return prisma.user.update({
      where: { id: created.user.id },
      data: {
        role: data.role,
        department: data.department ?? null,
        studentId: data.studentId ?? null,
        emailVerified: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        studentId: true,
        department: true,
        isActive: true,
        createdAt: true,
      },
    });
  }

  async getUserById(id: string, actor: AuthenticatedUser) {
    if (actor.id !== id && actor.role !== Role.ADMIN) {
      throw new AppError(
        "You do not have permission to view this profile.",
        403,
        "FORBIDDEN",
      );
    }

    const user = await usersRepository.findById(id);
    if (!user) {
      throw new AppError("User not found.", 404, "NOT_FOUND");
    }
    return user;
  }

  async updateOwnProfile(id: string, data: UpdateOwnProfileInput) {
    const existing = await prisma.user.findUnique({
      where: { id },
      select: { imagePublicId: true },
    });

    const updated = await usersRepository.updateById(id, data);

    const oldPublicId = existing?.imagePublicId;
    const imageReplacedOrCleared =
      oldPublicId &&
      ((data.imagePublicId !== undefined &&
        data.imagePublicId !== oldPublicId) ||
        data.image === null);

    if (imageReplacedOrCleared) {
      const refs = await prisma.user.count({
        where: { imagePublicId: oldPublicId, id: { not: id } },
      });
      if (refs === 0) {
        await deleteCloudinaryImage(oldPublicId);
      }
    }

    return updated;
  }

  getUploadSignature() {
    if (!isCloudinaryConfigured()) {
      throw new AppError(
        "Cloudinary image upload is not configured on the server.",
        503,
        "CLOUDINARY_NOT_CONFIGURED",
      );
    }
    return generateProfileUploadSignature();
  }

  async updateUser(id: string, data: UpdateUserInput) {
    const existing = await usersRepository.findById(id);
    if (!existing) {
      throw new AppError("User not found.", 404, "NOT_FOUND");
    }
    return usersRepository.updateById(id, data);
  }
}

export const usersService = new UsersService();
