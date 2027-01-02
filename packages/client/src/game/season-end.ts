import { seasonDay, seasonEndsAt, seasonOver } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { SEASON_DAYS } from "@o27/data";
import { formatCountdown, translate } from "./text";
import type { Lang } from "./text";

export function seasonClosed(state: PlayerState): boolean {
  return seasonOver(state, state.now);
}

export function closingCountdown(
  state: PlayerState,
  lang: Lang,
  hour: (at: number) => string = (at) =>
    new Date(at).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" }),
): string | null {
  const end = seasonEndsAt(state);
  if (state.now >= end || seasonDay(state, state.now) < SEASON_DAYS) return null;
  return translate(lang, "closing.countdown")
    .replace("{at}", hour(end))
    .replace("{left}", formatCountdown(end - state.now, lang));
}
