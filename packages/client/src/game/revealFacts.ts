import { CHEST_RANKS } from "@o27/data";
import type { TextKey } from "@o27/data";
import { boostsFact } from "./chestGains";
import { line, signed } from "./facts";
import type { Fact, LegendEntry } from "./facts";
import { cellsFact, heroLegend, summaryFacts } from "./heroFacts";
import type { Reveal, RevealSummary } from "./heroReveal";
import { heroName } from "./heroView";
import { isUnlocked } from "./revealKind";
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

function gainedCells(lang: Lang, { hero, cells }: Reveal): Fact {
  return {
    label: fillText(t(lang, "hero.gotCells"), { n: cells, name: heroName(lang, hero) }),
    parts: [{ icon: line("heroCells"), text: signed(lang, cells) }],
  };
}

export function toFindFact(lang: Lang): Fact {
  return { label: t(lang, "hero.toFind"), parts: [{ icon: line("lock") }] };
}

export function heroGainFact(lang: Lang, reveal: Reveal): Fact[] {
  if (reveal.kind === "cells")
    return [gainedCells(lang, reveal), cellsFact(lang, reveal.gathered, reveal.need)];
  if (reveal.amber === 0) return [];
  return [
    {
      label: fillText(t(lang, "hero.dupAmber"), { n: reveal.amber }),
      parts: [{ icon: line("amber"), text: signed(lang, reveal.amber) }],
    },
  ];
}

function lootFact(lang: Lang, reveal: Reveal, loot: RevealLoot): Fact {
  switch (loot) {
    case "cells":
      return gainedCells(lang, reveal);
    case "boosts":
      return boostsFact(lang, reveal.boosts);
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
  const unknown = reveal.kind === "cells" && !reveal.known;
  return [
    ...(unknown ? [toFindFact(lang)] : []),
    ...heroGainFact(lang, reveal),
    ...lootFacts(lang, reveal),
  ];
}

export function showsStars(reveal: Reveal): boolean {
  return reveal.kind !== "cells" && !isUnlocked(reveal) && reveal.amber === 0;
}

export function revealLegend(lang: Lang, head: Fact, reveal: Reveal): LegendEntry[] {
  const facts = [head, ...revealFacts(lang, reveal)];
  return heroLegend(lang, facts, showsStars(reveal) ? [line("star")] : []);
}

export function summaryLegend(lang: Lang, summary: RevealSummary): LegendEntry[] {
  const locked = summary.toFind.length > 0 ? [toFindFact(lang)] : [];
  return heroLegend(lang, [...locked, ...summaryFacts(lang, summary)]);
}
