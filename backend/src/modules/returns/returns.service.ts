import {
  BorrowRequestStatus,
  ItemCondition,
  Role,
} from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../middleware/error-handler.js";
import type { AuthenticatedUser } from "../../types/express.js";
import { borrowingRepository } from "../borrowing/borrowing.repository.js";
import { equipmentRepository } from "../equipment/equipment.repository.js";
import { returnsRepository } from "./returns.repository.js";
import type {
  ListReturnsQuery,
  ReturnEquipmentInput,
} from "./returns.validation.js";

export class ReturnsService {
  async recordReturn(receiverId: string, data: ReturnEquipmentInput) {
    return prisma.$transaction(async (tx) => {
      const request = await borrowingRepository.findByIdForUpdate(
        data.borrowRequestId,
        tx,
      );

      if (!request) {
        throw new AppError("Borrowing request not found.", 404, "NOT_FOUND");
      }

      if (request.returnRecord) {
        throw new AppError(
          "Equipment has already been returned for this request.",
          409,
          "DUPLICATE_RETURN",
        );
      }

      if (
        request.status !== BorrowRequestStatus.ISSUED &&
        request.status !== BorrowRequestStatus.OVERDUE
      ) {
        throw new AppError(
          `Only ISSUED or OVERDUE requests can be returned. Current status: ${request.status}.`,
          409,
          "INVALID_STATUS_TRANSITION",
        );
      }

      const now = new Date();
      const wasOverdue =
        request.status === BorrowRequestStatus.OVERDUE ||
        (request.issuance ? request.issuance.dueAt < now : false);

      const returnRecord = await returnsRepository.createReturnRecord(
        {
          borrowRequestId: request.id,
          receivedById: receiverId,
          returnedAt: now,
          conditionIn: data.conditionIn,
          notes: data.notes ?? null,
        },
        tx,
      );

      if (data.conditionIn !== ItemCondition.LOST) {
        await equipmentRepository.incrementStock(
          request.equipmentId,
          request.quantity,
          tx,
        );
      }

      await borrowingRepository.updateStatus(
        request.id,
        { status: BorrowRequestStatus.RETURNED },
        tx,
      );

      await borrowingRepository.createHistoryEntry(
        {
          borrowRequestId: request.id,
          actorId: receiverId,
          fromStatus: request.status,
          toStatus: BorrowRequestStatus.RETURNED,
          note:
            data.notes ??
            (wasOverdue
              ? `Equipment returned overdue (condition: ${data.conditionIn}).`
              : `Equipment returned (condition: ${data.conditionIn}).`),
        },
        tx,
      );

      return { returnRecord, wasOverdue };
    });
  }

  async listAllReturns(query: ListReturnsQuery) {
    const { items, total } = await returnsRepository.findMany({}, query);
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

  async listMyReturns(userId: string, query: ListReturnsQuery) {
    const { items, total } = await returnsRepository.findMany(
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

  async getReturnById(id: string, actor: AuthenticatedUser) {
    const record = await returnsRepository.findById(id);
    if (!record) {
      throw new AppError("Return record not found.", 404, "NOT_FOUND");
    }

    const isStaffOrAdmin =
      actor.role === Role.STAFF || actor.role === Role.ADMIN;
    if (!isStaffOrAdmin && record.borrowRequest.userId !== actor.id) {
      throw new AppError("Forbidden.", 403, "FORBIDDEN");
    }

    return record;
  }

  async markOverdue(actorId: string) {
    const now = new Date();
    const overdueRequests = await returnsRepository.findOverdueIssuedRequests(now);

    if (overdueRequests.length === 0) {
      return { updatedCount: 0 };
    }

    const ids = overdueRequests.map((r) => r.id);

    await prisma.$transaction(async (tx) => {
      await returnsRepository.markRequestsOverdue(ids, tx);
      await borrowingRepository.createHistoryEntries(
        ids.map((borrowRequestId) => ({
          borrowRequestId,
          actorId,
          fromStatus: BorrowRequestStatus.ISSUED,
          toStatus: BorrowRequestStatus.OVERDUE,
          note: "Marked overdue past dueAt.",
        })),
        tx,
      );
    });

    return { updatedCount: ids.length, borrowRequestIds: ids };
  }
}

export const returnsService = new ReturnsService();
