import { DAY_MS } from "@o27/core";
import { VISITORS } from "@o27/data";

export function visitorsPurge(now: number): Readonly<Record<string, unknown>> {
  return {
    p_cree_avant: new Date(now - VISITORS.keepDays * DAY_MS).toISOString(),
    p_limite: VISITORS.purgeBatch,
  };
}
