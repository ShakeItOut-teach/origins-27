import { z } from "zod/mini";

export const VisitorsSchema = z.strictObject({
  keepDays: z.int().check(z.gte(30), z.lte(400)),
  purgeBatch: z.int().check(z.gte(1), z.lte(10_000)),
});

export const VISITORS = VisitorsSchema.parse({ keepDays: 30, purgeBatch: 500 });
