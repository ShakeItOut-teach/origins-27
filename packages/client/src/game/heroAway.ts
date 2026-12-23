import { sortieViews } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { HeroId } from "@o27/data";
import { line } from "./facts";
import type { Fact } from "./facts";
import { fillText, formatDuration, translate } from "./text";
import type { Lang } from "./text";

function backIn(state: PlayerState, hero: HeroId, lang: Lang): string | null {
  const led = sortieViews(state).find((view) => view.leader === hero);
  return led === undefined ? null : formatDuration(led.returnsAt - state.now, lang);
}

export function awayFact(lang: Lang, state: PlayerState, hero: HeroId): Fact | null {
  const t = backIn(state, hero, lang);
  if (t === null) return null;
  const label = fillText(translate(lang, "cut.statusTime"), {
    s: translate(lang, "state.away"),
    t,
  });
  return { label, parts: [{ icon: line("homeward"), text: t }] };
}

export function awayText(lang: Lang, state: PlayerState, hero: HeroId): string | null {
  const t = backIn(state, hero, lang);
  return t === null ? null : fillText(translate(lang, "hero.away"), { t });
}
