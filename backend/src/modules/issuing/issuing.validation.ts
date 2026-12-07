import { z } from "zod";
import { ItemCondition } from "../../generated/prisma/client.js";

export const issueEquipmentSchema = z.object({
  borrowRequestId: z.string().trim().min(1),
  dueAt: z.coerce.date(),
  conditionOut: z.nativeEnum(ItemCondition).default(ItemCondition.GOOD),
  notes: z.string().trim().max(500).optional(),
});

export type IssueEquipmentInput = z.infer<typeof issueEquipmentSchema>;
