import { z } from "zod";
import { ItemCondition } from "../../generated/prisma/client.js";

export const issueEquipmentSchema = z.object({
  borrowRequestId: z.string().trim().min(1),
  dueAt: z.coerce.date(),
  conditionOut: z.nativeEnum(ItemCondition).default(ItemCondition.GOOD),
  notes: z.string().trim().max(500).optional(),
});

export const listIssuanceQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type IssueEquipmentInput = z.infer<typeof issueEquipmentSchema>;
export type ListIssuanceQuery = z.infer<typeof listIssuanceQuerySchema>;
