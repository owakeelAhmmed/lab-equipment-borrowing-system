import { BorrowRequestStatus, type Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import type { DbClient } from "../../types/db.js";
import type { CreateBorrowRequestInput, ListBorrowQuery } from "./borrowing.validation.js";

export class BorrowingRepository {
  async findActiveRequestForEquipment(
    userId: string,
    equipmentId: string,
    db: DbClient = prisma,
  ) {
    return db.borrowRequest.findFirst({
      where: {
        userId,
        equipmentId,
        status: {
          in: [
            BorrowRequestStatus.PENDING,
            BorrowRequestStatus.APPROVED,
            BorrowRequestStatus.ISSUED,
          ],
        },
      },
      select: { id: true, status: true },
    });
  }

  async createRequest(
    userId: string,
    data: CreateBorrowRequestInput,
    db: DbClient = prisma,
  ) {
    return db.borrowRequest.create({
      data: {
        userId,
        equipmentId: data.equipmentId,
        quantity: data.quantity,
        purpose: data.purpose,
        requestedStart: data.requestedStart,
        requestedEnd: data.requestedEnd,
        status: BorrowRequestStatus.PENDING,
      },
      include: {
        equipment: { select: { id: true, name: true, code: true } },
      },
    });
  }

  async findMany(
    where: Prisma.BorrowRequestWhereInput,
    query: ListBorrowQuery,
    includeUser: boolean,
    db: DbClient = prisma,
  ) {
    const [items, total] = await Promise.all([
      db.borrowRequest.findMany({
        where,
        include: {
          ...(includeUser
            ? { user: { select: { id: true, name: true, email: true, role: true } } }
            : {}),
          equipment: { select: { id: true, name: true, code: true } },
          issuance: true,
          returnRecord: true,
        },
        orderBy: { createdAt: "desc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      db.borrowRequest.count({ where }),
    ]);

    return { items, total };
  }

  async findByIdWithDetails(id: string, db: DbClient = prisma) {
    return db.borrowRequest.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        equipment: { include: { category: { select: { id: true, name: true } } } },
        reviewedBy: { select: { id: true, name: true, email: true } },
        issuance: true,
        returnRecord: true,
        history: {
          include: { actor: { select: { id: true, name: true, role: true } } },
          orderBy: { createdAt: "asc" },
        },
      },
    });
  }

  async findByIdForUpdate(id: string, db: DbClient = prisma) {
    return db.borrowRequest.findUnique({
      where: { id },
      include: { equipment: true, issuance: true, returnRecord: true },
    });
  }

  async updateStatus(
    id: string,
    data: Prisma.BorrowRequestUpdateInput,
    db: DbClient = prisma,
  ) {
    return db.borrowRequest.update({ where: { id }, data });
  }

  async createHistoryEntry(
    data: {
      borrowRequestId: string;
      actorId: string;
      fromStatus: BorrowRequestStatus | null;
      toStatus: BorrowRequestStatus;
      note: string | null;
    },
    db: DbClient = prisma,
  ) {
    return db.borrowingHistory.create({ data });
  }

  async createHistoryEntries(
    entries: Array<{
      borrowRequestId: string;
      actorId: string;
      fromStatus: BorrowRequestStatus;
      toStatus: BorrowRequestStatus;
      note: string;
    }>,
    db: DbClient = prisma,
  ) {
    return db.borrowingHistory.createMany({ data: entries });
  }
}

export const borrowingRepository = new BorrowingRepository();
