import { firstRaidOffered, nextSpyAt, raidEnergy } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Guard } from "./targetForecast";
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

export function firstRaidText(state: PlayerState, lang: Lang): string | undefined {
  return firstRaidOffered(state)
    ? fillText(translate(lang, "action.raidOffered"), { n: String(raidEnergy(state)) })
    : undefined;
}

export function noProbeText(state: PlayerState, lang: Lang): string {
  const left = (nextSpyAt(state) ?? state.now) - state.now;
  return fillText(translate(lang, "spy.empty"), { t: formatDuration(left, lang) });
}
