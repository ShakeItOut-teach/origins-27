import { nextSpyAt, raidEnergy } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { formatEnergy } from "./energyText";
import type { Fight, Guard } from "./targetForecast";
import { fillText, formatDuration, translate } from "./text";
import type { Lang } from "./text";
import { tutorialText } from "./tutorial";

const WAYS = {
  range: { spy: "cut.fore.unsure", grow: "cut.fore.unsureSeen" },
  none: { spy: "cut.fore.unseen", grow: "cut.fore.unseenHigher" },
} as const;

export function notEnoughText(guard: Guard, lang: Lang, canSpy = false): string {
  const spied = canSpy ? "spy" : "grow";
  const key =
    guard.known === "range" || guard.known === "none" ? WAYS[guard.known][spied] : "cut.fore.short";
  return tutorialText(translate(lang, key), (name) => translate(lang, name));
}

export function firstOdds(state: PlayerState, { guard, wins, force }: Fight, lang: Lang) {
  if (state.firstRaidDone || guard.known !== "range") return undefined;
  const middle = (guard.low + guard.high) / 2;
  return wins(force(state.troops), middle) ? translate(lang, "cut.fore.likely") : undefined;
}

export interface SendOffer {
  readonly word: string;
  readonly energy: string;
}

export function firstRaidOffer(state: PlayerState, lang: Lang): SendOffer | undefined {
  return state.firstRaidDone
    ? undefined
    : {
        word: translate(lang, "action.raidOffered"),
        energy: formatEnergy(raidEnergy(state), lang),
      };
}

export function noProbeText(state: PlayerState, lang: Lang): string {
  const left = (nextSpyAt(state) ?? state.now) - state.now;
  return fillText(translate(lang, "spy.empty"), { t: formatDuration(left, lang) });
}
