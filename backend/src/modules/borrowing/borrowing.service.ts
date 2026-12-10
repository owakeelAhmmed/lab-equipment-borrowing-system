import {
  BorrowRequestStatus,
  EquipmentStatus,
  Role,
} from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../middleware/error-handler.js";
import type { AuthenticatedUser } from "../../types/express.js";
import { equipmentRepository } from "../equipment/equipment.repository.js";
import { borrowingRepository } from "./borrowing.repository.js";
import type {
  CreateBorrowRequestInput,
  ListBorrowQuery,
} from "./borrowing.validation.js";

export class BorrowingService {
  async submitRequest(userId: string, data: CreateBorrowRequestInput) {
    if (data.requestedEnd <= data.requestedStart) {
      throw new AppError(
        "requestedEnd must be after requestedStart.",
        400,
        "INVALID_DATE_RANGE",
      );
    }

    const equipment = await equipmentRepository.findEquipmentById(data.equipmentId);
    if (!equipment) {
      throw new AppError("Equipment not found.", 404, "NOT_FOUND");
    }

    if (equipment.status !== EquipmentStatus.AVAILABLE) {
      throw new AppError(
        "Equipment is not currently available for borrowing.",
        409,
        "EQUIPMENT_UNAVAILABLE",
      );
    }

    if (data.quantity > equipment.availableQuantity) {
      throw new AppError(
        `Requested quantity (${data.quantity}) exceeds available stock (${equipment.availableQuantity}).`,
        409,
        "INSUFFICIENT_STOCK",
      );
    }

    const existingActive =
      await borrowingRepository.findActiveRequestForEquipment(
        userId,
        data.equipmentId,
      );
    if (existingActive) {
      throw new AppError(
        "You already have an active borrowing request for this equipment.",
        409,
        "DUPLICATE_ACTIVE_REQUEST",
      );
    }

    return prisma.$transaction(async (tx) => {
      const request = await borrowingRepository.createRequest(userId, data, tx);
      await borrowingRepository.createHistoryEntry(
        {
          borrowRequestId: request.id,
          actorId: userId,
          fromStatus: null,
          toStatus: BorrowRequestStatus.PENDING,
          note: "Borrowing request submitted.",
        },
        tx,
      );
      return request;
    });
  }

  async listMyRequests(userId: string, query: ListBorrowQuery) {
    const where = {
      userId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.equipmentId ? { equipmentId: query.equipmentId } : {}),
      ...(query.search
        ? {
            OR: [
              { purpose: { contains: query.search, mode: "insensitive" as const } },
              {
                equipment: {
                  name: { contains: query.search, mode: "insensitive" as const },
                },
              },
              {
                equipment: {
                  code: { contains: query.search, mode: "insensitive" as const },
                },
              },
            ],
          }
        : {}),
    };
    const { items, total } = await borrowingRepository.findMany(
      where,
      query,
      false,
    );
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

  async listAllRequests(query: ListBorrowQuery) {
    const where = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.equipmentId ? { equipmentId: query.equipmentId } : {}),
      ...(query.search
        ? {
            OR: [
              { purpose: { contains: query.search, mode: "insensitive" as const } },
              {
                equipment: {
                  name: { contains: query.search, mode: "insensitive" as const },
                },
              },
              {
                equipment: {
                  code: { contains: query.search, mode: "insensitive" as const },
                },
              },
            ],
          }
        : {}),
    };
    const { items, total } = await borrowingRepository.findMany(
      where,
      query,
      true,
    );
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

  async getRequestDetails(id: string, actor: AuthenticatedUser) {
    const request = await borrowingRepository.findByIdWithDetails(id);
    if (!request) {
      throw new AppError("Borrowing request not found.", 404, "NOT_FOUND");
    }

    const isStaffOrAdmin =
      actor.role === Role.STAFF || actor.role === Role.ADMIN;
    if (!isStaffOrAdmin && request.userId !== actor.id) {
      throw new AppError("Forbidden.", 403, "FORBIDDEN");
    }

    return request;
  }

  async approveRequest(id: string, reviewerId: string, note?: string) {
    const existing = await borrowingRepository.findByIdForUpdate(id);
    if (!existing) {
      throw new AppError("Borrowing request not found.", 404, "NOT_FOUND");
    }

    if (existing.userId === reviewerId) {
      throw new AppError(
        "You cannot approve your own borrowing request.",
        403,
        "SELF_APPROVAL_FORBIDDEN",
      );
    }

    if (existing.status !== BorrowRequestStatus.PENDING) {
      throw new AppError(
        `Cannot approve a request with status ${existing.status}.`,
        409,
        "INVALID_STATUS_TRANSITION",
      );
    }

    if (existing.quantity > existing.equipment.availableQuantity) {
      throw new AppError(
        "Insufficient available stock to approve this request.",
        409,
        "INSUFFICIENT_STOCK",
      );
    }

    return prisma.$transaction(async (tx) => {
      const updated = await borrowingRepository.updateStatus(
        id,
        {
          status: BorrowRequestStatus.APPROVED,
          reviewedBy: { connect: { id: reviewerId } },
          reviewedAt: new Date(),
          reviewNote: note ?? null,
        },
        tx,
      );

      await borrowingRepository.createHistoryEntry(
        {
          borrowRequestId: id,
          actorId: reviewerId,
          fromStatus: BorrowRequestStatus.PENDING,
          toStatus: BorrowRequestStatus.APPROVED,
          note: note ?? "Request approved.",
        },
        tx,
      );

      return updated;
    });
  }

  async rejectRequest(id: string, reviewerId: string, note?: string) {
    const existing = await borrowingRepository.findByIdForUpdate(id);
    if (!existing) {
      throw new AppError("Borrowing request not found.", 404, "NOT_FOUND");
    }

    if (existing.userId === reviewerId) {
      throw new AppError(
        "You cannot reject your own borrowing request.",
        403,
        "SELF_REVIEW_FORBIDDEN",
      );
    }

    if (existing.status !== BorrowRequestStatus.PENDING) {
      throw new AppError(
        `Cannot reject a request with status ${existing.status}.`,
        409,
        "INVALID_STATUS_TRANSITION",
      );
    }

    return prisma.$transaction(async (tx) => {
      const updated = await borrowingRepository.updateStatus(
        id,
        {
          status: BorrowRequestStatus.REJECTED,
          reviewedBy: { connect: { id: reviewerId } },
          reviewedAt: new Date(),
          reviewNote: note ?? null,
        },
        tx,
      );

      await borrowingRepository.createHistoryEntry(
        {
          borrowRequestId: id,
          actorId: reviewerId,
          fromStatus: BorrowRequestStatus.PENDING,
          toStatus: BorrowRequestStatus.REJECTED,
          note: note ?? "Request rejected.",
        },
        tx,
      );

      return updated;
    });
  }

  async cancelRequest(id: string, actorId: string) {
    const existing = await borrowingRepository.findByIdForUpdate(id);
    if (!existing) {
      throw new AppError("Borrowing request not found.", 404, "NOT_FOUND");
    }

    if (existing.userId !== actorId) {
      throw new AppError(
        "Only the requester can cancel this request.",
        403,
        "FORBIDDEN",
      );
    }

    if (
      existing.status !== BorrowRequestStatus.PENDING &&
      existing.status !== BorrowRequestStatus.APPROVED
    ) {
      throw new AppError(
        `Cannot cancel a request with status ${existing.status}.`,
        409,
        "INVALID_STATUS_TRANSITION",
      );
    }

    return prisma.$transaction(async (tx) => {
      const updated = await borrowingRepository.updateStatus(
        id,
        { status: BorrowRequestStatus.CANCELLED },
        tx,
      );

      await borrowingRepository.createHistoryEntry(
        {
          borrowRequestId: id,
          actorId,
          fromStatus: existing.status,
          toStatus: BorrowRequestStatus.CANCELLED,
          note: "Request cancelled by requester.",
        },
        tx,
      );

      return updated;
    });
  }
}

export const borrowingService = new BorrowingService();
