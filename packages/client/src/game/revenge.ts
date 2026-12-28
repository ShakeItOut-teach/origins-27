import { isAlly, reachableRivals } from "@o27/core";
import type { PlayerState, Report, Rival } from "@o27/core";
import { attackToAvenge, essencesOpen, paidToday } from "@o27/core/hero-page";
import { FIGHT_ESSENCES } from "@o27/data";
import { ESSENCE_WORDS } from "./essenceReport";
import { legendOf, line } from "./facts";
import type { LegendEntry } from "./facts";
import type { Lang } from "./text";

const REVENGE_MS = FIGHT_ESSENCES.revengeHours * 3_600_000;

export interface RevengeOffer {
  readonly rival: Rival;
  readonly leftMs: number;
  readonly essences: number;
}

export function revengeOffer(state: PlayerState, rival: Rival): RevengeOffer | null {
  if (!essencesOpen(state) || isAlly(state, rival)) return null;
  const attackedAt = attackToAvenge(state, rival.id, rival.human, state.now);
  const { essences, perDay } = FIGHT_ESSENCES.gains.revenge;
  if (attackedAt === null || paidToday(state, "revenge", state.now) >= perDay) return null;
  if (!reachableRivals(state).some(({ id }) => id === rival.id)) return null;
  return { rival, leftMs: attackedAt + REVENGE_MS - state.now, essences };
}

export function revengeLegend(lang: Lang, state: PlayerState, rival: Rival): LegendEntry[] {
  const icons = revengeOffer(state, rival) === null ? [] : [line("heroCells")];
  return legendOf(lang, icons, undefined, ESSENCE_WORDS);
}

export function revengeFor(state: PlayerState, report: Report): RevengeOffer | null {
  if (report.kind !== "defense" || !essencesOpen(state)) return null;
  const rival = reachableRivals(state).find(({ id }) => id === report.who);
  return rival === undefined ? null : revengeOffer(state, rival);
}
