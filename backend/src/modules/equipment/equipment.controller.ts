import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/api-response.js";
import { equipmentService } from "./equipment.service.js";
import type {
  CreateCategoryInput,
  CreateEquipmentInput,
  ListEquipmentQuery,
  UpdateCategoryInput,
  UpdateEquipmentInput,
} from "./equipment.validation.js";

export class EquipmentController {
  async listCategories(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const categories = await equipmentService.listCategories();
      sendSuccess(res, categories);
    } catch (error) {
      next(error);
    }
  }

  async getCategoryById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const category = await equipmentService.getCategoryById(
        String(req.params.id),
      );
      sendSuccess(res, category);
    } catch (error) {
      next(error);
    }
  }

  async createCategory(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const category = await equipmentService.createCategory(
        req.body as CreateCategoryInput,
      );
      sendSuccess(res, category, 201, "Category created.");
    } catch (error) {
      next(error);
    }
  }

  async updateCategory(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const updated = await equipmentService.updateCategory(
        String(req.params.id),
        req.body as UpdateCategoryInput,
      );
      sendSuccess(res, updated, 200, "Category updated.");
    } catch (error) {
      next(error);
    }
  }

  async deleteCategory(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const result = await equipmentService.deleteCategory(
        String(req.params.id),
      );
      sendSuccess(res, result, 200, "Category deleted.");
    } catch (error) {
      next(error);
    }
  }

  async listEquipment(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const query = res.locals.validatedQuery as ListEquipmentQuery;
      const result = await equipmentService.listEquipment(query);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  async getEquipmentById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const item = await equipmentService.getEquipmentById(
        String(req.params.id),
      );
      sendSuccess(res, item);
    } catch (error) {
      next(error);
    }
  }

  async createEquipment(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const created = await equipmentService.createEquipment(
        req.body as CreateEquipmentInput,
      );
      sendSuccess(res, created, 201, "Equipment created.");
    } catch (error) {
      next(error);
    }
  }

  async updateEquipment(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const updated = await equipmentService.updateEquipment(
        String(req.params.id),
        req.body as UpdateEquipmentInput,
      );
      sendSuccess(res, updated, 200, "Equipment updated.");
    } catch (error) {
      next(error);
    }
  }

  async deleteEquipment(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const result = await equipmentService.deleteEquipment(
        String(req.params.id),
      );
      sendSuccess(res, result, 200, "Equipment deleted.");
    } catch (error) {
      next(error);
    }
  }

  async getUploadSignature(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const signature = equipmentService.getUploadSignature();
      sendSuccess(res, signature, 200, "Upload signature generated.");
    } catch (error) {
      next(error);
    }
  }
}

export const equipmentController = new EquipmentController();
