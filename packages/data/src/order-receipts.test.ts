import { describe, expect, it } from "vitest";
import { ORDER_RECEIPTS, OrderReceiptsSchema, RATE_LIMITS } from "./index";
import { SEASON_CLOSING } from "./closing";

const allowed = (change: object): boolean =>
  OrderReceiptsSchema.safeParse({ ...ORDER_RECEIPTS, ...change }).success;

describe("le détail des actions (ADR 0267)", () => {
  it("part après sept jours, la durée décidée par le propriétaire, jamais plus tôt", () => {
    expect(ORDER_RECEIPTS.keepDays).toBe(7);
    expect(allowed({ keepDays: 6, resendDays: 5 })).toBe(false);
  });

  it("un appareil cesse de renvoyer un ordre avant que sa ligne puisse partir", () => {
    expect(ORDER_RECEIPTS.resendDays).toBeLessThan(ORDER_RECEIPTS.keepDays);
    expect(allowed({ resendDays: ORDER_RECEIPTS.keepDays })).toBe(false);
  });

  it("une visite par période efface plus que le compte le plus rapide n'écrit", () => {
    const { max, windowSeconds } = RATE_LIMITS.ordre;
    const written = (max * SEASON_CLOSING.purgeEveryMinutes * 60) / windowSeconds;
    expect(ORDER_RECEIPTS.purgeBatch * ORDER_RECEIPTS.purgePasses).toBeGreaterThan(2 * written);
  });
});
