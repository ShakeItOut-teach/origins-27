import { z } from "zod/mini";
import { TROOP_IDS } from "./ids";
import type { TroopId } from "./ids";
import type { TroopsSchema } from "./troops";

const positiveInt = z.int().check(z.positive());
const percent = z.int().check(z.gte(1), z.lte(100));

export const SplicingSchema = z.strictObject({
  costPercent: percent,
  timePercent: z.int().check(z.gte(100)),
  refundPercent: percent,
  maxSpendPercent: percent,
  queueSize: positiveInt,
  groupsPerLot: positiveInt,
});

export const SPLICING = {
  costPercent: 90,
  timePercent: 300,
  refundPercent: 50,
  maxSpendPercent: 90,
  queueSize: 5,
  groupsPerLot: 20,
} satisfies z.input<typeof SplicingSchema>;

export const TROOP_NEXT: Readonly<Partial<Record<TroopId, TroopId>>> = {
  hunter: "toxic",
  toxic: "rotifer",
  rotifer: "chaetognath",
  chaetognath: "eurypterid",
  armored: "guardian",
  guardian: "tardigrade",
  tardigrade: "ostracod",
  ostracod: "trilobite",
  swift: "scout",
  scout: "copepod",
  copepod: "krill",
  krill: "conodont",
  carrier: "salp",
  salp: "larvacean",
  larvacean: "nautiloid",
};

export function splicingHolds(balance: { readonly troops: z.infer<typeof TroopsSchema> }): boolean {
  return TROOP_IDS.every((id) => {
    const next = TROOP_NEXT[id];
    if (next === undefined) return true;
    const [from, to] = [balance.troops[id], balance.troops[next]];
    return to.rank === from.rank + 1 && to.upkeep >= from.upkeep;
  });
}
