import { BorrowRequestStatus, Role } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../middleware/error-handler.js";
import type { AuthenticatedUser } from "../../types/express.js";
import { borrowingRepository } from "../borrowing/borrowing.repository.js";
import { equipmentRepository } from "../equipment/equipment.repository.js";
import { issuingRepository } from "./issuing.repository.js";
import type {
  IssueEquipmentInput,
  ListIssuanceQuery,
} from "./issuing.validation.js";

export class IssuingService {
  async issueEquipment(issuerId: string, data: IssueEquipmentInput) {
    if (data.dueAt <= new Date()) {
      throw new AppError(
        "dueAt must be in the future.",
        400,
        "INVALID_DUE_DATE",
      );
    }

    return prisma.$transaction(async (tx) => {
      const request = await borrowingRepository.findByIdForUpdate(
        data.borrowRequestId,
        tx,
      );

      if (!request) {
        throw new AppError("Borrowing request not found.", 404, "NOT_FOUND");
      }

      if (request.issuance) {
        throw new AppError(
          "Equipment has already been issued for this request.",
          409,
          "DUPLICATE_ISSUANCE",
        );
      }

      if (request.status !== BorrowRequestStatus.APPROVED) {
        throw new AppError(
          `Only APPROVED requests can be issued. Current status: ${request.status}.`,
          409,
          "INVALID_STATUS_TRANSITION",
        );
      }

      const stockUpdate = await equipmentRepository.decrementStockIfAvailable(
        request.equipmentId,
        request.quantity,
        tx,
      );

      if (stockUpdate.count === 0) {
        throw new AppError(
          "Insufficient available stock or equipment unavailable.",
          409,
          "INSUFFICIENT_STOCK",
        );
      }

      const issuance = await issuingRepository.createIssuance(
        {
          borrowRequestId: request.id,
          issuedById: issuerId,
          dueAt: data.dueAt,
          conditionOut: data.conditionOut,
          notes: data.notes ?? null,
        },
        tx,
      );

      await borrowingRepository.updateStatus(
        request.id,
        { status: BorrowRequestStatus.ISSUED },
        tx,
      );

      await borrowingRepository.createHistoryEntry(
        {
          borrowRequestId: request.id,
          actorId: issuerId,
          fromStatus: BorrowRequestStatus.APPROVED,
          toStatus: BorrowRequestStatus.ISSUED,
          note: data.notes ?? "Equipment issued to borrower.",
        },
        tx,
      );

      return issuance;
    });
  }

  async listAllIssuances(query: ListIssuanceQuery) {
    const { items, total } = await issuingRepository.findMany({}, query);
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

  async listMyIssuances(userId: string, query: ListIssuanceQuery) {
    const { items, total } = await issuingRepository.findMany(
      { borrowRequest: { userId } },
      query,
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

  async getIssuanceById(id: string, actor: AuthenticatedUser) {
    const issuance = await issuingRepository.findById(id);
    if (!issuance) {
      throw new AppError("Issuance record not found.", 404, "NOT_FOUND");
    }

    const isStaffOrAdmin =
      actor.role === Role.STAFF || actor.role === Role.ADMIN;
    if (!isStaffOrAdmin && issuance.borrowRequest.userId !== actor.id) {
      throw new AppError("Forbidden.", 403, "FORBIDDEN");
    }

    return issuance;
  }
}

export const issuingService = new IssuingService();
