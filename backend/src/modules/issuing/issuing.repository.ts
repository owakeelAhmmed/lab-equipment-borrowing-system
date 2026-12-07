import type { ItemCondition } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import type { DbClient } from "../../types/db.js";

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
}

export const issuingRepository = new IssuingRepository();
