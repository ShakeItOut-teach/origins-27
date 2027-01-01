import {
  aliveParty,
  cellsMissing,
  freeTroops,
  groupsOut,
  partySize,
  sortieRefusal,
  sortieTarget,
} from "@o27/core";
import type { PlayerState, SortieRefusal } from "@o27/core";
import { keptOne } from "./recheck";
import type { Reading } from "./recheck";
import { fillText, formatDuration, translate } from "./text";
import type { Lang } from "./text";
import { tutorialText } from "./tutorial";

const backIn = (at: number, now: number, lang: Lang): string =>
  formatDuration(Math.max(1000, at - now), lang);

export const backTime = (at: number, now: number, lang: Lang): string =>
  at > now ? formatDuration(at - now, lang) : translate(lang, "versus.waiting");

export function sortiesFull(now: number, places: number, backAt: number, lang: Lang): string {
  const key = backAt > now ? "state.sortiesFull" : "state.sortiesHeld";
  return fillText(translate(lang, key), { n: places, t: backIn(backAt, now, lang) });
}

const refusalKept = keptOne<SortieRefusal | null>();

export const sortieReading = (state: PlayerState, asked: string): Reading => ({
  key: [
    asked,
    state.autoHarvest,
    ...state.sorties.flatMap((trip) => [sortieTarget(trip), trip.returnsAt, trip.cancelled]),
  ].join(","),
  amounts: [state.energy, ...Object.values(state.resources)],
});

export function sortieBlocked(state: PlayerState, target: string, lang: Lang): string | null {
  const refusal = refusalKept(state.now, sortieReading(state, target), () =>
    sortieRefusal(state, target),
  );
  if (refusal === null) return null;
  if (refusal.reason === "sortiesFull") {
    return sortiesFull(state.now, refusal.places, refusal.backAt, lang);
  }
  if (refusal.backAt <= state.now) return translate(lang, "versus.waiting");
  const t = backIn(refusal.backAt, state.now, lang);
  return fillText(translate(lang, "state.sameTarget"), { t });
}

export function cellsBlocked(state: PlayerState, lang: Lang): string | null {
  if (partySize(freeTroops(state)) > 0) return null;
  if (partySize(aliveParty(state)) === 0)
    return tutorialText(translate(lang, "state.noTroops"), (key) => translate(lang, key));
  if (partySize(state.troops) > 0) return translate(lang, "state.allPlaced");
  const { escort, now, splicing } = state;
  const missing = cellsMissing(state, aliveParty(state));
  const ready = splicing?.nextAt ?? Infinity;
  if (missing === "locked")
    return fillText(translate(lang, "state.allSplicing"), {
      o: translate(lang, "organelle.spliceosome.name"),
      t: backIn(ready, now, lang),
    });
  const groups = groupsOut(state).map((group) => group.returnsAt);
  const alive = escort !== null && partySize(escort.party) > partySize(escort.losses);
  const first = Math.min(
    ...[...groups, (alive ? escort.returnsAt : null) ?? Infinity].filter((at) => at > now),
  );
  if (missing === "both") {
    const t = backIn(Math.min(first, ready), now, lang);
    return fillText(translate(lang, "state.outOrSplicing"), { t });
  }
  if (first < Infinity) {
    return fillText(translate(lang, "state.allOut"), { t: backIn(first, now, lang) });
  }
  return translate(lang, groups.length > 0 ? "versus.waiting" : "state.allGuarding");
}
