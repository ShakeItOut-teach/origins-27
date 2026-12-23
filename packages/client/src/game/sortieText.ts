import { groupsOut, partySize, sortieRefusal } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { fillText, formatDuration, translate } from "./text";
import type { Lang } from "./text";

const backIn = (at: number, now: number, lang: Lang): string =>
  formatDuration(Math.max(1000, at - now), lang);

export function sortiesFull(now: number, places: number, backAt: number, lang: Lang): string {
  const t = backIn(backAt, now, lang);
  return fillText(translate(lang, "state.sortiesFull"), { n: places, t });
}

export function sortieBlocked(state: PlayerState, target: string, lang: Lang): string | null {
  const refusal = sortieRefusal(state, target);
  if (refusal === null) return null;
  if (refusal.reason === "sortiesFull") {
    return sortiesFull(state.now, refusal.places, refusal.backAt, lang);
  }
  const t = backIn(refusal.backAt, state.now, lang);
  return fillText(translate(lang, "state.sameTarget"), { t });
}

export function cellsBlocked(state: PlayerState, lang: Lang): string | null {
  if (partySize(state.troops) > 0) return null;
  const groups = groupsOut(state);
  if (groups.length === 0) return translate(lang, "state.noTroops");
  const first = Math.min(...groups.map((group) => group.returnsAt));
  return fillText(translate(lang, "state.allOut"), { t: backIn(first, state.now, lang) });
}
