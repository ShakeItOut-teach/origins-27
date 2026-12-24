import { CHEST_RANKS } from "@o27/data";
import type { TextKey } from "@o27/data";
import { boostsFact } from "./chestGains";
import { factIcons, legendOf, line, signed } from "./facts";
import type { Fact, LegendEntry, LegendWords } from "./facts";
import { HERO_WORDS, heroLegend, summaryFacts } from "./heroFacts";
import { cellsFact, gainedAmberFact } from "./heroPurse";
import type { Reveal, RevealSummary } from "./heroReveal";
import { heroName } from "./heroView";
import { isToFind, isUnlocked } from "./revealKind";
import { revealLoot } from "./revealLoot";
import type { RevealLoot } from "./revealLoot";
import { countOf, fillText, translate } from "./text";
import type { Lang } from "./text";

const t = (lang: Lang, key: TextKey): string => translate(lang, key);

export function capsuleFact(lang: Lang, n: number, max: number, arrival: boolean): Fact {
  return {
    label: fillText(t(lang, arrival ? "hero.capsuleArrival" : "hero.capsuleOf"), { n, max }),
    parts: [{ icon: line("chest"), text: countOf(lang, n, max) }],
  };
}

function rankFact(lang: Lang, reveal: Reveal): Fact {
  const n = CHEST_RANKS.indexOf(reveal.rank) + 1;
  return {
    label: fillText(t(lang, "hero.rankLine"), { n, max: CHEST_RANKS.length }),
    parts: [{ icon: line("rank"), text: String(n) }],
  };
}

export function gainedCells(lang: Lang, { hero, cells }: Pick<Reveal, "hero" | "cells">): Fact {
  return {
    label: fillText(t(lang, "hero.gotCells"), { n: cells, name: heroName(lang, hero) }),
    parts: [{ icon: line("heroCells"), text: signed(lang, cells) }],
  };
}

export function toFindFact(lang: Lang): Fact {
  return { label: t(lang, "hero.toFind"), parts: [{ icon: line("lock") }] };
}

export function heroGainFact(lang: Lang, reveal: Reveal): Fact[] {
  if (isUnlocked(reveal)) return [];
  const gained = gainedCells(lang, reveal);
  return !reveal.gauged ? [gained] : [gained, cellsFact(lang, reveal.gathered, reveal.need)];
}

function lootFact(lang: Lang, reveal: Reveal, loot: RevealLoot): Fact {
  switch (loot) {
    case "cells":
      return gainedCells(lang, reveal);
    case "boosts":
      return boostsFact(lang, reveal.boosts);
    case "amber":
      return gainedAmberFact(lang, reveal.amber);
    case "rank":
      return rankFact(lang, reveal);
    case "guaranteed":
      return { label: t(lang, "hero.guaranteedHit"), parts: [{ icon: line("guaranteed") }] };
  }
}

export function lootFacts(lang: Lang, reveal: Reveal): Fact[] {
  return revealLoot(reveal).map((loot) => lootFact(lang, reveal, loot));
}

export function revealFacts(lang: Lang, reveal: Reveal): Fact[] {
  return [
    ...(isToFind(reveal) ? [toFindFact(lang)] : []),
    ...heroGainFact(lang, reveal),
    ...lootFacts(lang, reveal),
  ];
}

function gainLegend(lang: Lang, facts: readonly Fact[]): LegendEntry[] {
  const words: LegendWords = { ...HERO_WORDS, heroCells: "legend.heroCellsGained" };
  return legendOf(lang, factIcons(facts), undefined, words);
}

export function revealLegend(lang: Lang, head: Fact, reveal: Reveal): LegendEntry[] {
  const facts = [head, ...revealFacts(lang, reveal)];
  const counted = reveal.kind === "cells" && reveal.gauged;
  return counted ? heroLegend(lang, facts) : gainLegend(lang, facts);
}

export function summaryLegend(lang: Lang, summary: RevealSummary): LegendEntry[] {
  const { heroes } = summary;
  const locked = heroes.some(({ state }) => state === "toFind") ? [toFindFact(lang)] : [];
  const gained = heroes.filter(({ cells }) => cells > 0).map((one) => gainedCells(lang, one));
  return gainLegend(lang, [...locked, ...gained, ...summaryFacts(lang, summary)]);
}
