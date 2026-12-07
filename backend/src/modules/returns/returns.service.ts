import { BorrowRequestStatus, ItemCondition } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../middleware/error-handler.js";
import { borrowingRepository } from "../borrowing/borrowing.repository.js";
import { equipmentRepository } from "../equipment/equipment.repository.js";
import { returnsRepository } from "./returns.repository.js";
import type { ReturnEquipmentInput } from "./returns.validation.js";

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
