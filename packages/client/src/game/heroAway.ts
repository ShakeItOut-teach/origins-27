import { sortieViews } from "@o27/core";
import type { PlayerState, SortieView } from "@o27/core";
import type { HeroId } from "@o27/data";
import { marchStatus } from "./cutText";
import { MARCH_PHASES } from "./cutTrips";
import { line } from "./facts";
import type { Fact } from "./facts";
import { fillText, formatDuration, translate } from "./text";
import type { Lang } from "./text";

function ledBy(state: PlayerState, hero: HeroId): SortieView | undefined {
  return sortieViews(state).find((view) => view.leader === hero);
}

export function awayFact(lang: Lang, state: PlayerState, hero: HeroId): Fact | null {
  const led = ledBy(state, hero);
  if (led === undefined) return null;
  if (led.returnsAt <= state.now) {
    return { label: translate(lang, "versus.waiting"), parts: [{ icon: line("homeward") }] };
  }
  const left = led.returnsAt - state.now;
  return {
    label: marchStatus(lang, MARCH_PHASES[led.phase], left),
    parts: [{ icon: line("homeward"), text: formatDuration(left, lang) }],
  };
}

export function awayText(lang: Lang, state: PlayerState, hero: HeroId): string | null {
  const led = ledBy(state, hero);
  if (led === undefined) return null;
  if (led.returnsAt <= state.now) return translate(lang, "versus.waiting");
  const t = formatDuration(led.returnsAt - state.now, lang);
  return fillText(translate(lang, "hero.away"), { t });
}
