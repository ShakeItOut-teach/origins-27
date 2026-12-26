import { sortieViews } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { contenders } from "@o27/core/hero-page";
import type { Contender } from "@o27/core/hero-page";
import type { HeroSlot, TextKey } from "@o27/data";
import { line } from "./facts";
import type { LegendEntry } from "./facts";
import { awayFact } from "./heroAway";
import { heroName } from "./heroView";
import { heroBonusFact, heroBonusSigned } from "./statFacts";
import { fillText, formatDuration, translate } from "./text";
import type { Lang } from "./text";

export type StripBadge = "homeward" | "defense" | "attack";

export interface StripHero extends Contender {
  readonly here: boolean;
  readonly name: string;
  readonly value: string;
  readonly label: string;
  readonly moves: boolean;
  readonly badge: StripBadge | null;
}

const BADGES = { offense: "attack", defense: "defense" } as const;

function badgeOf(one: Contender, slot: HeroSlot): StripBadge | null {
  if (one.away) return "homeward";
  return one.holds === null || one.holds === slot ? null : BADGES[one.holds];
}

function backIn(lang: Lang, state: PlayerState, one: Contender): string {
  const led = sortieViews(state).find((view) => view.leader === one.hero);
  if (led === undefined || led.returnsAt <= state.now) return "";
  return formatDuration(led.returnsAt - state.now, lang);
}

export function stripHeroes(lang: Lang, state: PlayerState, slot: HeroSlot): StripHero[] {
  return contenders(state, slot).map((one) => {
    const name = heroName(lang, one.hero);
    const { stat, hundredths } = one.bonus;
    const badge = badgeOf(one, slot);
    const said = [
      one.away
        ? (awayFact(lang, state, one.hero)?.label ?? "")
        : heroBonusFact(lang, stat, hundredths).label,
      ...(badge === "defense" ? [translate(lang, "hero.placedDefense")] : []),
      ...(badge === "attack" ? [translate(lang, "hero.placedOffense")] : []),
    ];
    return {
      ...one,
      ...{ name, badge, moves: !one.away && stat === "travelTime" },
      here: one.holds === slot && !one.away,
      value: one.away ? backIn(lang, state, one) : heroBonusSigned(lang, hundredths),
      label: said.reduce((a, b) => fillText(translate(lang, "hero.stripLabel"), { a, b }), name),
    };
  });
}

export function stripShown(state: PlayerState, slot: HeroSlot): boolean {
  const all = contenders(state, slot);
  return all.length > 1 || (all.length === 1 && all[0]?.holds !== slot);
}

const STRIP_WORDS: Readonly<Record<StripBadge, TextKey>> = {
  homeward: "legend.heroOut",
  defense: "legend.heroGuards",
  attack: "legend.heroLeads",
};

export function stripLegend(lang: Lang, state: PlayerState, slot: HeroSlot): LegendEntry[] {
  const heroes = stripHeroes(lang, state, slot);
  const entry = (id: StripBadge | "route", key: TextKey): LegendEntry => ({
    ...{ id, icon: line(id) },
    text: translate(lang, key),
  });
  const badges = (["defense", "attack", "homeward"] as const).filter((badge) =>
    heroes.some((one) => one.badge === badge),
  );
  return [
    ...badges.map((badge) => entry(badge, STRIP_WORDS[badge])),
    ...(heroes.some((one) => one.moves) ? [entry("route", "legend.heroRoute")] : []),
  ];
}

export function joinLegend(
  lang: Lang,
  entries: readonly LegendEntry[],
  more: readonly LegendEntry[],
): LegendEntry[] {
  return more.reduce<LegendEntry[]>(
    (all, one) => {
      const known = all.find((entry) => entry.id === one.id);
      if (known === undefined) return [...all, one];
      if (known.text.includes(one.text)) return all;
      const text = fillText(translate(lang, "purse.both"), { a: known.text, b: one.text });
      return all.map((entry) => (entry === known ? { ...entry, text } : entry));
    },
    [...entries],
  );
}
