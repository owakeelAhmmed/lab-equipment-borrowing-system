import { z } from "zod";
import { BorrowRequestStatus } from "../../generated/prisma/client.js";

export const createBorrowRequestSchema = z.object({
  equipmentId: z.string().trim().min(1),
  quantity: z.number().int().min(1).max(100).default(1),
  purpose: z.string().trim().min(3).max(500),
  requestedStart: z.coerce.date(),
  requestedEnd: z.coerce.date(),
});

export const listBorrowQuerySchema = z.object({
  status: z.nativeEnum(BorrowRequestStatus).optional(),
  search: z.string().trim().optional(),
  equipmentId: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const reviewBorrowRequestSchema = z.object({
  note: z.string().trim().max(500).optional(),
});

export type CreateBorrowRequestInput = z.infer<typeof createBorrowRequestSchema>;
export type ListBorrowQuery = z.infer<typeof listBorrowQuerySchema>;
export type ReviewBorrowRequestInput = z.infer<typeof reviewBorrowRequestSchema>;
