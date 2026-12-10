import {
  deleteCloudinaryImage,
  generateEquipmentUploadSignature,
  isCloudinaryConfigured,
} from "../../lib/cloudinary.js";
import { AppError } from "../../middleware/error-handler.js";
import { equipmentRepository } from "./equipment.repository.js";
import type {
  CreateCategoryInput,
  CreateEquipmentInput,
  ListEquipmentQuery,
  UpdateCategoryInput,
  UpdateEquipmentInput,
} from "./equipment.validation.js";

export class EquipmentService {
  async listCategories() {
    return equipmentRepository.findAllCategories();
  }

  async getCategoryById(id: string) {
    const category = await equipmentRepository.findCategoryById(id);
    if (!category) {
      throw new AppError("Category not found.", 404, "NOT_FOUND");
    }
    return category;
  }

  async createCategory(data: CreateCategoryInput) {
    return equipmentRepository.createCategory(data);
  }

  async updateCategory(id: string, data: UpdateCategoryInput) {
    const existing = await equipmentRepository.findCategoryById(id);
    if (!existing) {
      throw new AppError("Category not found.", 404, "NOT_FOUND");
    }
    return equipmentRepository.updateCategory(id, data);
  }

  async deleteCategory(id: string) {
    const existing = await equipmentRepository.findCategoryById(id);
    if (!existing) {
      throw new AppError("Category not found.", 404, "NOT_FOUND");
    }
    if (existing._count.equipment > 0) {
      throw new AppError(
        "Cannot delete category that still has equipment assigned.",
        409,
        "CATEGORY_IN_USE",
      );
    }
    await equipmentRepository.deleteCategory(id);
    return { id };
  }

  async listEquipment(query: ListEquipmentQuery) {
    const { items, total } = await equipmentRepository.findAllEquipment(query);
    return {
      items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async getEquipmentById(id: string) {
    const item = await equipmentRepository.findEquipmentById(id);
    if (!item) {
      throw new AppError("Equipment not found.", 404, "NOT_FOUND");
    }
    return item;
  }

  async createEquipment(data: CreateEquipmentInput) {
    const availableQuantity = data.availableQuantity ?? data.totalQuantity;
    if (availableQuantity > data.totalQuantity) {
      throw new AppError(
        "availableQuantity cannot exceed totalQuantity.",
        400,
        "INVALID_QUANTITY",
      );
    }

    const category = await equipmentRepository.findCategoryById(data.categoryId);
    if (!category) {
      throw new AppError(
        "Equipment category not found.",
        404,
        "CATEGORY_NOT_FOUND",
      );
    }

    return equipmentRepository.createEquipment({ ...data, availableQuantity });
  }

  async updateEquipment(id: string, data: UpdateEquipmentInput) {
    const existing = await equipmentRepository.findEquipmentById(id);
    if (!existing) {
      throw new AppError("Equipment not found.", 404, "NOT_FOUND");
    }

    const nextTotal = data.totalQuantity ?? existing.totalQuantity;
    const nextAvailable = data.availableQuantity ?? existing.availableQuantity;
    if (nextAvailable > nextTotal) {
      throw new AppError(
        "availableQuantity cannot exceed totalQuantity.",
        400,
        "INVALID_QUANTITY",
      );
    }

    const updated = await equipmentRepository.updateEquipment(id, data);

    const oldPublicId = existing.imagePublicId;
    const imageReplacedOrCleared =
      oldPublicId &&
      ((data.imagePublicId !== undefined && data.imagePublicId !== oldPublicId) ||
        data.imageUrl === null);

    if (imageReplacedOrCleared) {
      const refs = await equipmentRepository.countByImagePublicId(oldPublicId, id);
      if (refs === 0) {
        await deleteCloudinaryImage(oldPublicId);
      }
    }

    return updated;
  }

  async deleteEquipment(id: string) {
    const existing = await equipmentRepository.findEquipmentById(id);
    if (!existing) {
      throw new AppError("Equipment not found.", 404, "NOT_FOUND");
    }
    if (existing._count.borrowRequests > 0) {
      throw new AppError(
        "Cannot delete equipment with existing borrowing history. Mark it as RETIRED instead.",
        409,
        "EQUIPMENT_IN_USE",
      );
    }
    await equipmentRepository.deleteEquipment(id);

    if (existing.imagePublicId) {
      const refs = await equipmentRepository.countByImagePublicId(
        existing.imagePublicId
      );
      if (refs === 0) {
        await deleteCloudinaryImage(existing.imagePublicId);
      }
    }

    return { id };
  }

  getUploadSignature() {
    if (!isCloudinaryConfigured()) {
      throw new AppError(
        "Cloudinary image upload is not configured on the server.",
        503,
        "CLOUDINARY_NOT_CONFIGURED",
      );
    }
    return generateEquipmentUploadSignature();
  }
}

export const equipmentService = new EquipmentService();
