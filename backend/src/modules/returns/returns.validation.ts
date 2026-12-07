import { z } from "zod";
import { ItemCondition } from "../../generated/prisma/client.js";

export const returnEquipmentSchema = z.object({
  borrowRequestId: z.string().trim().min(1),
  conditionIn: z.nativeEnum(ItemCondition).default(ItemCondition.GOOD),
  notes: z.string().trim().max(500).optional(),
});

export type ReturnEquipmentInput = z.infer<typeof returnEquipmentSchema>;
