import { DAY_MS } from "@o27/core";
import { SEASON_OPENING } from "@o27/data";

export function archivesPurge(now: number): Readonly<Record<string, unknown>> {
  return {
    p_avant: new Date(now - SEASON_OPENING.keepDays * DAY_MS).toISOString(),
    p_limite: SEASON_OPENING.purgeBatch,
  };
}
