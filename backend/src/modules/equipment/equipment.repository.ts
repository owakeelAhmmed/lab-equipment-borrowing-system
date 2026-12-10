import { EquipmentStatus, type Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import type { DbClient } from "../../types/db.js";
import type {
  CreateCategoryInput,
  CreateEquipmentInput,
  ListEquipmentQuery,
  UpdateCategoryInput,
  UpdateEquipmentInput,
} from "./equipment.validation.js";

export class EquipmentRepository {
  async findAllCategories(db: DbClient = prisma) {
    return db.equipmentCategory.findMany({
      include: { _count: { select: { equipment: true } } },
      orderBy: { name: "asc" },
    });
  }

  async findCategoryById(id: string, db: DbClient = prisma) {
    return db.equipmentCategory.findUnique({
      where: { id },
      include: { _count: { select: { equipment: true } } },
    });
  }

  async createCategory(data: CreateCategoryInput, db: DbClient = prisma) {
    return db.equipmentCategory.create({ data });
  }

  async updateCategory(
    id: string,
    data: UpdateCategoryInput,
    db: DbClient = prisma,
  ) {
    return db.equipmentCategory.update({ where: { id }, data });
  }

  async deleteCategory(id: string, db: DbClient = prisma) {
    return db.equipmentCategory.delete({ where: { id } });
  }

  async findAllEquipment(query: ListEquipmentQuery, db: DbClient = prisma) {
    const {
      search,
      categoryId,
      status,
      availableOnly,
      page,
      limit,
      sortBy,
      sortOrder,
    } = query;

    const where: Prisma.EquipmentWhereInput = {
      ...(categoryId ? { categoryId } : {}),
      ...(status ? { status } : {}),
      ...(availableOnly
        ? { availableQuantity: { gt: 0 }, status: EquipmentStatus.AVAILABLE }
        : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { code: { contains: search, mode: "insensitive" } },
              { serialNumber: { contains: search, mode: "insensitive" } },
              { description: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      db.equipment.findMany({
        where,
        include: { category: { select: { id: true, name: true } } },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.equipment.count({ where }),
    ]);

    return { items, total };
  }

  async findEquipmentById(id: string, db: DbClient = prisma) {
    return db.equipment.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true } },
        _count: { select: { borrowRequests: true } },
      },
    });
  }

  async createEquipment(
    data: CreateEquipmentInput & { availableQuantity: number },
    db: DbClient = prisma,
  ) {
    return db.equipment.create({
      data,
      include: { category: { select: { id: true, name: true } } },
    });
  }

  async updateEquipment(
    id: string,
    data: UpdateEquipmentInput,
    db: DbClient = prisma,
  ) {
    return db.equipment.update({
      where: { id },
      data,
      include: { category: { select: { id: true, name: true } } },
    });
  }

  async deleteEquipment(id: string, db: DbClient = prisma) {
    return db.equipment.delete({ where: { id } });
  }

  async decrementStockIfAvailable(
    equipmentId: string,
    quantity: number,
    db: DbClient = prisma,
  ) {
    return db.equipment.updateMany({
      where: {
        id: equipmentId,
        status: EquipmentStatus.AVAILABLE,
        availableQuantity: { gte: quantity },
      },
      data: {
        availableQuantity: { decrement: quantity },
      },
    });
  }

  async incrementStock(
    equipmentId: string,
    quantity: number,
    db: DbClient = prisma,
  ) {
    return db.equipment.update({
      where: { id: equipmentId },
      data: {
        availableQuantity: { increment: quantity },
      },
    });
  }

  async countByImagePublicId(
    imagePublicId: string,
    excludeId?: string,
    db: DbClient = prisma,
  ) {
    return db.equipment.count({
      where: {
        imagePublicId,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }
}

export const equipmentRepository = new EquipmentRepository();
