import type { ItemCondition, Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import type { DbClient } from "../../types/db.js";
import type { ListIssuanceQuery } from "./issuing.validation.js";

export class IssuingRepository {
  async createIssuance(
    data: {
      borrowRequestId: string;
      issuedById: string;
      dueAt: Date;
      conditionOut: ItemCondition;
      notes: string | null;
    },
    db: DbClient = prisma,
  ) {
    return db.issuance.create({ data });
  }

  async findMany(
    where: Prisma.IssuanceWhereInput,
    query: ListIssuanceQuery,
    db: DbClient = prisma,
  ) {
    const [items, total] = await Promise.all([
      db.issuance.findMany({
        where,
        include: {
          issuedBy: { select: { id: true, name: true, email: true } },
          borrowRequest: {
            include: {
              user: { select: { id: true, name: true, email: true } },
              equipment: { select: { id: true, name: true, code: true } },
            },
          },
        },
        orderBy: { issuedAt: "desc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      db.issuance.count({ where }),
    ]);
    return { items, total };
  }

  async findById(id: string, db: DbClient = prisma) {
    return db.issuance.findUnique({
      where: { id },
      include: {
        issuedBy: { select: { id: true, name: true, email: true } },
        borrowRequest: {
          include: {
            user: { select: { id: true, name: true, email: true } },
            equipment: { select: { id: true, name: true, code: true } },
          },
        },
      },
    });
  }
}

export const issuingRepository = new IssuingRepository();
