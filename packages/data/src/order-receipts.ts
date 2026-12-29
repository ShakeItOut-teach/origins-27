import { z } from "zod/mini";

export const OrderReceiptsSchema = z
  .strictObject({
    keepDays: z.int().check(z.gte(7), z.lte(30)),
    resendDays: z.int().check(z.gte(1)),
    purgeBatch: z.int().check(z.gte(1), z.lte(50_000)),
    purgePasses: z.int().check(z.gte(1), z.lte(10)),
  })
  .check(z.refine((rules) => rules.resendDays < rules.keepDays));

export const ORDER_RECEIPTS = OrderReceiptsSchema.parse({
  keepDays: 7,
  resendDays: 6,
  purgeBatch: 20_000,
  purgePasses: 5,
});
