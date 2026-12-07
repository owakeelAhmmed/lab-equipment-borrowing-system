import {
  BorrowRequestStatus,
  type ItemCondition,
  type Prisma,
} from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import type { DbClient } from "../../types/db.js";
import type { ListReturnsQuery } from "./returns.validation.js";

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

  async findMany(
    where: Prisma.ReturnRecordWhereInput,
    query: ListReturnsQuery,
    db: DbClient = prisma,
  ) {
    const [items, total] = await Promise.all([
      db.returnRecord.findMany({
        where,
        include: {
          receivedBy: { select: { id: true, name: true, email: true } },
          borrowRequest: {
            include: {
              user: { select: { id: true, name: true, email: true } },
              equipment: { select: { id: true, name: true, code: true } },
            },
          },
        },
        orderBy: { returnedAt: "desc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      db.returnRecord.count({ where }),
    ]);

    return { items, total };
  }

  async findById(id: string, db: DbClient = prisma) {
    return db.returnRecord.findUnique({
      where: { id },
      include: {
        receivedBy: { select: { id: true, name: true, email: true } },
        borrowRequest: {
          include: {
            user: { select: { id: true, name: true, email: true } },
            equipment: { select: { id: true, name: true, code: true } },
          },
        },
      },
    });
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
