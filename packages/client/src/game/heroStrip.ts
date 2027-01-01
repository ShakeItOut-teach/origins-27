import { sortieViews } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { contenders } from "@o27/core/hero-page";
import type { Contender } from "@o27/core/hero-page";
import { MARCHES, plannedLead } from "@o27/core/marches-page";
import type { HeroId, HeroSlot, TextKey } from "@o27/data";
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

function badgeOf(state: PlayerState, one: Contender, chosen: HeroId | null): StripBadge | null {
  if (one.away) return "homeward";
  if (one.hero === chosen) return null;
  if (one.holds !== null) return BADGES[one.holds];
  return state.marches.custom && leadsElsewhere(state, one.hero) ? "attack" : null;
}

function backIn(lang: Lang, state: PlayerState, one: Contender): string {
  const led = sortieViews(state).find((view) => view.leader === one.hero);
  if (led === undefined || led.returnsAt <= state.now) return "";
  return formatDuration(led.returnsAt - state.now, lang);
}

const leadsElsewhere = (state: PlayerState, hero: HeroId): boolean =>
  MARCHES.some((march) => plannedLead(state, march) === hero);

export function stripHeroes(
  lang: Lang,
  state: PlayerState,
  slot: HeroSlot,
  lead?: HeroId | null,
): StripHero[] {
  const chosen = lead === undefined ? state.heroes[slot] : lead;
  return contenders(state, slot).map((one) => {
    const name = heroName(lang, one.hero);
    const { stat, hundredths } = one.bonus;
    const badge = badgeOf(state, one, chosen);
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
      here: one.hero === chosen && (lead !== undefined || !one.away),
      value: one.away ? backIn(lang, state, one) : heroBonusSigned(lang, hundredths),
      label: said.reduce((a, b) => fillText(translate(lang, "hero.stripLabel"), { a, b }), name),
    };
  });
}

const STRIP_WORDS: Readonly<Record<StripBadge, TextKey>> = {
  homeward: "legend.heroOut",
  defense: "legend.heroGuards",
  attack: "legend.heroLeads",
};

export function stripLegend(
  lang: Lang,
  state: PlayerState,
  slot: HeroSlot,
  lead?: HeroId | null,
): LegendEntry[] {
  const heroes = stripHeroes(lang, state, slot, lead);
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
