import { z } from "zod";
import { ItemCondition } from "../../generated/prisma/client.js";

export const returnEquipmentSchema = z.object({
  borrowRequestId: z.string().trim().min(1),
  conditionIn: z.nativeEnum(ItemCondition).default(ItemCondition.GOOD),
  notes: z.string().trim().max(500).optional(),
});

export const listReturnsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type ReturnEquipmentInput = z.infer<typeof returnEquipmentSchema>;
export type ListReturnsQuery = z.infer<typeof listReturnsQuerySchema>;
