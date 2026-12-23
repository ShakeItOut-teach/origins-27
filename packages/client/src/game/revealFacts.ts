import { CHEST_RANKS, HEROES } from "@o27/data";
import type { TextKey } from "@o27/data";
import { boostsFact } from "./chestGains";
import { line, signed } from "./facts";
import type { Fact } from "./facts";
import { cellsFact, countOf } from "./heroFacts";
import type { Reveal } from "./heroReveal";
import { heroName } from "./heroView";
import { revealLoot } from "./revealLoot";
import type { RevealLoot } from "./revealLoot";
import { fillText, translate } from "./text";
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

export function heroGainFact(lang: Lang, reveal: Reveal): Fact[] {
  const name = heroName(lang, reveal.hero);
  const star: Fact = {
    label: fillText(t(lang, "hero.newStar"), { n: reveal.stars, max: HEROES.maxStars }),
    parts: [{ icon: line("star"), text: countOf(lang, reveal.stars, HEROES.maxStars) }],
  };
  const fresh: Fact = {
    label: t(lang, "hero.newHero"),
    parts: [{ icon: line("heroes"), text: signed(lang, 1) }],
  };
  const cells: Fact = {
    label: fillText(t(lang, "hero.gotCells"), { n: reveal.cells, name }),
    parts: [{ icon: line("heroCells"), text: signed(lang, reveal.cells) }],
  };
  const amber: Fact = {
    label: fillText(t(lang, "hero.dupAmber"), { n: reveal.amber }),
    parts: [{ icon: line("amber"), text: signed(lang, reveal.amber) }],
  };
  switch (reveal.kind) {
    case "new":
      return [fresh];
    case "star":
      return [star];
    case "amber":
      return [amber];
    case "formed":
      if (reveal.amber > 0) return [cells, amber];
      if (reveal.stars > 0) return [cells, star];
      return [{ ...cells, label: fillText(t(lang, "hero.formed"), { name }) }, fresh];
    case "cells":
      return [cells, cellsFact(lang, reveal.gathered, reveal.need)];
  }
}

function lootFact(lang: Lang, reveal: Reveal, loot: RevealLoot): Fact {
  switch (loot) {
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
  return [...heroGainFact(lang, reveal), ...lootFacts(lang, reveal)];
}
