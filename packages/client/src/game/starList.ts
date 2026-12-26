import { payableStars, starUpCost, starsInOrder } from "@o27/core";
import type { PlayerState, StarCost } from "@o27/core";
import { starUpRefusal } from "@o27/core/hero-page";
import { HERO_IDS, HERO_SLOTS } from "@o27/data";
import type { HeroId } from "@o27/data";
import { legendOf, line } from "./facts";
import type { LegendEntry } from "./facts";
import { heroLegend } from "./heroFacts";
import { starGauges } from "./heroGrowthFacts";
import type { GaugeFact } from "./heroGrowthFacts";
import { amberFact, cellsFact } from "./heroPurse";
import { heroName } from "./heroView";
import { fillText, formatCount, formatShortCount, pluralForm, translate } from "./text";
import type { Lang } from "./text";
import { purseShown } from "./starPurse";
import { isVisible } from "./unlock";

export interface NearStar {
  readonly hero: HeroId;
  readonly cells: { readonly now: number; readonly max: number } | null;
}

export interface PurseFace {
  readonly label: string;
  readonly amber: string;
  readonly amberMax: string | null;
  readonly stars: number;
  readonly near: NearStar | null;
}

export interface StarRow {
  readonly hero: HeroId;
  readonly ready: boolean;
  readonly gauges: readonly GaugeFact[];
}

export function starReady(state: PlayerState, hero: HeroId): boolean {
  return isVisible("heroGrowth", state.tier) && starUpRefusal(state.heroes, hero) === null;
}

export function starReadyAway(state: PlayerState): boolean {
  const placed = HERO_SLOTS.map((slot) => state.heroes[slot]);
  return HERO_IDS.some((hero) => !placed.includes(hero) && starReady(state, hero));
}

function nearFace(state: PlayerState, lang: Lang, hero: HeroId, cost: StarCost): PurseFace {
  const { cells, amber } = state.heroes;
  const full = cells[hero] >= cost.cells;
  const near = fillText(translate(lang, "purse.near"), {
    name: heroName(lang, hero),
    cells: cellsFact(lang, cells[hero], cost.cells).label,
  });
  return {
    label: fillText(translate(lang, "purse.both"), {
      a: amberFact(lang, amber, full ? cost.amber : undefined).label,
      b: near,
    }),
    amber: formatShortCount(amber, lang),
    amberMax: full ? formatCount(cost.amber, lang) : null,
    stars: 0,
    near: { hero, cells: full ? null : { now: cells[hero], max: cost.cells } },
  };
}

export function purseFace(state: PlayerState, lang: Lang): PurseFace {
  const { heroes } = state;
  const stars = payableStars(heroes);
  const [hero] = starsInOrder(heroes);
  const owned = hero === undefined ? undefined : heroes.owned[hero];
  const cost = hero === undefined || owned === undefined ? null : starUpCost(hero, owned);
  if (stars === 0 && hero !== undefined && cost !== null) return nearFace(state, lang, hero, cost);
  const held = amberFact(lang, heroes.amber).label;
  const many = fillText(translate(lang, `purse.stars.${pluralForm(stars, lang)}`), { n: stars });
  return {
    label: stars === 0 ? held : fillText(translate(lang, "purse.both"), { a: held, b: many }),
    amber: formatShortCount(heroes.amber, lang),
    amberMax: null,
    stars,
    near: null,
  };
}

export function purseLegend(state: PlayerState, lang: Lang): LegendEntry[] {
  if (!purseShown(state)) return [];
  const { stars, near } = purseFace(state, lang);
  const signs = legendOf(lang, [line("amber"), ...(stars > 0 ? [line("star")] : [])]);
  const cells = near?.cells ?? null;
  if (cells === null) return signs;
  const max = fillText(translate(lang, "counter.of"), { n: formatCount(cells.max, lang) });
  const mark = `${formatCount(cells.now, lang)}${max}`;
  const text = translate(lang, "legend.heroCells");
  return [...signs, { id: "purse-cells", icon: null, mark, look: "legend-count", text }];
}

export function starRows(state: PlayerState, lang: Lang): readonly StarRow[] {
  const { heroes } = state;
  const next = starsInOrder(heroes);
  const done = HERO_IDS.filter((hero) => heroes.owned[hero] !== undefined && !next.includes(hero));
  return [...next, ...done].map((hero) => {
    const owned = heroes.owned[hero];
    const cost = owned === undefined ? null : starUpCost(hero, owned);
    return {
      hero,
      ready: starReady(state, hero),
      gauges: cost === null ? [] : starGauges(lang, heroes, hero, cost),
    };
  });
}

export function listLegend(state: PlayerState, lang: Lang): LegendEntry[] {
  const rows = starRows(state, lang);
  const facts = rows.flatMap((row) => row.gauges.map((gauge) => gauge.fact));
  const stars = rows.length > 0 ? [line("star")] : [];
  const signs = heroLegend(lang, [amberFact(lang, state.heroes.amber), ...facts], stars);
  if (!rows.some((row) => row.ready)) return signs;
  const ready = { mark: "", look: "wait-dot on-legend", text: translate(lang, "purse.ready") };
  return [...signs, { id: "star-ready", icon: null, ...ready }];
}
