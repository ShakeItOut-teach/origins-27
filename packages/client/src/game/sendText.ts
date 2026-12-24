import { nextSpyAt } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Guard } from "./targetForecast";
import { fillText, formatDuration, translate } from "./text";
import type { Lang } from "./text";
import { tutorialText } from "./tutorial";

export function notEnoughText(guard: Guard, lang: Lang, canSpy = false): string {
  const unsure = canSpy ? "cut.fore.unsure" : "cut.fore.unsureSeen";
  const key = guard.known === "range" ? unsure : "cut.fore.short";
  return tutorialText(translate(lang, key), (name) => translate(lang, name));
}

export function noProbeText(state: PlayerState, lang: Lang): string {
  const left = (nextSpyAt(state) ?? state.now) - state.now;
  return fillText(translate(lang, "spy.empty"), { t: formatDuration(left, lang) });
}
