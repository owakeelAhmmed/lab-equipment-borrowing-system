import { z } from "zod";
import { Role } from "../../generated/prisma/client.js";

export const updateOwnProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    department: z.string().trim().max(120).nullable().optional(),
    studentId: z.string().trim().max(60).nullable().optional(),
    image: z.string().trim().url().max(500).nullable().optional(),
    imagePublicId: z.string().trim().max(300).nullable().optional(),
  })
  .strict();

export const createUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  role: z.nativeEnum(Role).default(Role.STAFF),
  department: z.string().trim().max(120).nullable().optional(),
  studentId: z.string().trim().max(60).nullable().optional(),
});

export const updateUserSchema = z.object({
  role: z.nativeEnum(Role).optional(),
  isActive: z.boolean().optional(),
  department: z.string().trim().max(120).nullable().optional(),
  studentId: z.string().trim().max(60).nullable().optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateOwnProfileInput = z.infer<typeof updateOwnProfileSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
