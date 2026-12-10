import { Role } from "../../generated/prisma/client.js";
import { AppError } from "../../middleware/error-handler.js";
import type { AuthenticatedUser } from "../../types/express.js";
import { usersRepository } from "./users.repository.js";
import type {
  UpdateOwnProfileInput,
  UpdateUserInput,
} from "./users.validation.js";

export class UsersService {
  async listUsers() {
    return usersRepository.findAll();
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
    return usersRepository.updateById(id, data);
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
