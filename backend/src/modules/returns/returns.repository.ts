import { BorrowRequestStatus, type ItemCondition } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import type { DbClient } from "../../types/db.js";

export class ReturnsRepository {
  async createReturnRecord(
    data: {
      borrowRequestId: string;
      receivedById: string;
      returnedAt: Date;
      conditionIn: ItemCondition;
      notes: string | null;
    },
    db: DbClient = prisma,
  ) {
    return db.returnRecord.create({ data });
  }

  async findOverdueIssuedRequests(now: Date, db: DbClient = prisma) {
    return db.borrowRequest.findMany({
      where: {
        status: BorrowRequestStatus.ISSUED,
        issuance: { dueAt: { lt: now } },
      },
      select: { id: true },
    });
  }

  async markRequestsOverdue(ids: string[], db: DbClient = prisma) {
    return db.borrowRequest.updateMany({
      where: { id: { in: ids } },
      data: { status: BorrowRequestStatus.OVERDUE },
    });
  }
}

export const returnsRepository = new ReturnsRepository();
