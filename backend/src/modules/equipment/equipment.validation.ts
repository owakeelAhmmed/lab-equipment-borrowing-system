import { z } from "zod";
import { EquipmentStatus } from "../../generated/prisma/client.js";

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

export const listEquipmentQuerySchema = z.object({
  search: z.string().trim().optional(),
  categoryId: z.string().trim().optional(),
  status: z.nativeEnum(EquipmentStatus).optional(),
  availableOnly: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z
    .enum(["name", "code", "createdAt", "availableQuantity", "totalQuantity"])
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const createEquipmentSchema = z.object({
  name: z.string().trim().min(2).max(150),
  code: z.string().trim().min(2).max(60),
  description: z.string().trim().max(1000).optional(),
  categoryId: z.string().trim().min(1),
  totalQuantity: z.number().int().min(1),
  availableQuantity: z.number().int().min(0).optional(),
  status: z.nativeEnum(EquipmentStatus).optional(),
  location: z.string().trim().max(150).optional(),
  brand: z.string().trim().max(100).nullable().optional(),
  model: z.string().trim().max(100).nullable().optional(),
  serialNumber: z.string().trim().max(100).nullable().optional(),
  purchaseDate: z.string().datetime().nullable().optional(),
  purchasePrice: z.number().nonnegative().nullable().optional(),
  imageUrl: z.string().trim().url().max(500).nullable().optional(),
  imagePublicId: z.string().trim().max(300).nullable().optional(),
});

export const updateEquipmentSchema = createEquipmentSchema.partial();

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type ListEquipmentQuery = z.infer<typeof listEquipmentQuerySchema>;
export type CreateEquipmentInput = z.infer<typeof createEquipmentSchema>;
export type UpdateEquipmentInput = z.infer<typeof updateEquipmentSchema>;
