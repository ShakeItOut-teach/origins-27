import { spiesAt } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Guard } from "./targetForecast";
import { fillText, formatAway, translate } from "./text";
import type { Lang } from "./text";
import { tutorialText } from "./tutorial";

const HOUR_MS = 3_600_000;

export function notEnoughText(guard: Guard, lang: Lang, canSpy = false): string {
  const unsure = canSpy ? "cut.fore.unsure" : "cut.fore.unsureSeen";
  const key = guard.known === "range" ? unsure : "cut.fore.short";
  return tutorialText(translate(lang, key), (name) => translate(lang, name));
}

export function noProbeText(state: PlayerState, lang: Lang): string {
  const next = spiesAt(state, state.now).spiesAt + BALANCE.rivals.spy.regenHours * HOUR_MS;
  return fillText(translate(lang, "spy.empty"), { t: formatAway(next - state.now, lang) });
}
