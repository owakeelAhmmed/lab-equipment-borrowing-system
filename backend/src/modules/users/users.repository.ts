import { prisma } from "../../lib/prisma.js";
import type { DbClient } from "../../types/db.js";
import type {
  UpdateOwnProfileInput,
  UpdateUserInput,
} from "./users.validation.js";

export class UsersRepository {
  async findAll(db: DbClient = prisma) {
    return db.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        image: true,
        imagePublicId: true,
        studentId: true,
        department: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async findById(id: string, db: DbClient = prisma) {
    return db.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        image: true,
        imagePublicId: true,
        studentId: true,
        department: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async updateById(
    id: string,
    data: UpdateUserInput | UpdateOwnProfileInput,
    db: DbClient = prisma,
  ) {
    return db.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        image: true,
        imagePublicId: true,
        studentId: true,
        department: true,
        isActive: true,
        updatedAt: true,
      },
    });
  }
}

export const usersRepository = new UsersRepository();
