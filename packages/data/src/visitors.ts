import { z } from "zod";

export const VisitorsSchema = z.strictObject({
  keepDays: z.number().int().min(30).max(400),
  purgeBatch: z.number().int().min(1).max(10_000),
});

export const VISITORS = VisitorsSchema.parse({ keepDays: 30, purgeBatch: 500 });
