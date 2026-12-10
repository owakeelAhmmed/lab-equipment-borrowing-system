import { z } from "zod";
import { Role } from "../../generated/prisma/client.js";

export const updateOwnProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    department: z.string().trim().max(120).nullable().optional(),
    studentId: z.string().trim().max(60).nullable().optional(),
  })
  .strict();

export const updateUserSchema = z.object({
  role: z.nativeEnum(Role).optional(),
  isActive: z.boolean().optional(),
  department: z.string().trim().max(120).nullable().optional(),
  studentId: z.string().trim().max(60).nullable().optional(),
});

export type UpdateOwnProfileInput = z.infer<typeof updateOwnProfileSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
