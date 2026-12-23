import { heroProgress, starUpCost, starUpRefusal } from "@o27/core";
import type { Heroes, OwnedHero, StarCost } from "@o27/core";
import { HEROES } from "@o27/data";
import type { HeroId, TextKey } from "@o27/data";
import { line, signed } from "./facts";
import type { Fact } from "./facts";
import { heroName } from "./heroView";
import { countOf, fillText, formatCount, translate } from "./text";
import type { Lang } from "./text";

const t = (lang: Lang, key: TextKey): string => translate(lang, key);

export function experienceFact(lang: Lang, owned: OwnedHero): Fact {
  const { level, experience, needed } = heroProgress(owned);
  if (needed === null)
    return { label: t(lang, "hero.levelMax"), parts: [{ icon: line("levelUp"), level }] };
  return {
    label: fillText(t(lang, "hero.experience"), {
      n: formatCount(experience, lang),
      max: formatCount(needed, lang),
      level: level + 1,
    }),
    parts: [{ icon: line("levelUp"), text: countOf(lang, experience, needed) }],
  };
}

export function starCostFact(lang: Lang, cost: StarCost): Fact {
  const cells = formatCount(cost.cells, lang);
  const amber = formatCount(cost.amber, lang);
  return {
    label: fillText(t(lang, "hero.starCost"), { cells, amber }),
    parts: [
      { icon: line("heroCells"), text: cells },
      { icon: line("amber"), text: amber },
    ],
  };
}

export function starMissingFact(lang: Lang, heroes: Heroes, hero: HeroId, cost: StarCost): Fact {
  const cells = Math.max(0, cost.cells - heroes.cells[hero]);
  const amber = Math.max(0, cost.amber - heroes.amber);
  const key: TextKey =
    amber === 0
      ? "hero.starMissingCells"
      : cells === 0
        ? "hero.starMissingAmber"
        : "hero.starMissing";
  return {
    label: fillText(t(lang, key), {
      cells: formatCount(cells, lang),
      amber: formatCount(amber, lang),
    }),
    parts: [
      ...(cells > 0 ? [{ icon: line("heroCells"), text: signed(lang, -cells) }] : []),
      ...(amber > 0 ? [{ icon: line("amber"), text: signed(lang, -amber) }] : []),
    ],
  };
}

export function devourFact(lang: Lang, hero: HeroId): Fact {
  const share = countOf(lang, 1, HEROES.devourLevelDivisor);
  return {
    label: fillText(t(lang, "hero.devourNote"), { name: heroName(lang, hero), share }),
    parts: [{ text: share }],
  };
}

export function growthFacts(lang: Lang, heroes: Heroes, hero: HeroId, owned: OwnedHero): Fact[] {
  const experience = experienceFact(lang, owned);
  const cost = starUpCost(hero, owned);
  if (cost === null) return [experience];
  const missing = starUpRefusal(heroes, hero) !== null;
  return [
    experience,
    missing ? starMissingFact(lang, heroes, hero, cost) : starCostFact(lang, cost),
  ];
}
