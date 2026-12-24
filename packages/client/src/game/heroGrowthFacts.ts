import { heroPower } from "@o27/core";
import { heroProgress, slotBonusWith, withStar } from "@o27/core/hero-page";
import type { Heroes, OwnedHero, PlayerState, StarCost } from "@o27/core";
import { BALANCE, HEROES, HERO_SLOTS } from "@o27/data";
import type { HeroId, StatId, TextKey } from "@o27/data";
import { line, sideShape, signed } from "./facts";
import type { Fact, FactPart } from "./facts";
import { heroName, slotFits } from "./heroView";
import { signedPercent } from "./researchTree";
import { bonusText, changeFact, statFact } from "./statFacts";
import { fillText, formatCount, translate } from "./text";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

const t = (lang: Lang, key: TextKey): string => translate(lang, key);

function outOf(lang: Lang, n: number, max: number): string {
  return fillText(t(lang, "count.outOf"), {
    n: formatCount(n, lang),
    max: formatCount(max, lang),
  });
}

export interface GaugeFact {
  readonly fact: Fact;
  readonly now: number;
  readonly max: number;
}

export function experienceGauge(lang: Lang, owned: OwnedHero): GaugeFact | null {
  const { level, experience, needed } = heroProgress(owned);
  if (needed === null) return null;
  return {
    fact: {
      label: fillText(t(lang, "hero.experience"), {
        n: formatCount(experience, lang),
        max: formatCount(needed, lang),
        level: level + 1,
      }),
      parts: [{ text: outOf(lang, experience, needed) }],
    },
    now: experience,
    max: needed,
  };
}

export function experienceNotes(lang: Lang, tier: number): string[] {
  const { timesHuman, timesLeviathan } = HEROES.experience;
  const times = fillText(t(lang, "hero.times"), { n: timesLeviathan });
  return [
    t(lang, "hero.helpLevel"),
    ...(tier >= BALANCE.rivals.versus.tier
      ? [fillText(t(lang, "hero.helpHuman"), { n: timesHuman })]
      : []),
    ...(isVisible("zoneEvents", tier) ? [`${t(lang, "event.leviathan.name")} ${times}.`] : []),
  ];
}

export function sourcesFact(lang: Lang, tier: number): Fact {
  const times = (n: number): string => fillText(t(lang, "hero.times"), { n });
  const { timesPve, timesHuman } = HEROES.experience;
  const camps: FactPart[] =
    tier < BALANCE.rivals.versus.tier
      ? []
      : [
          { icon: sideShape("pve"), text: times(timesPve) },
          { icon: sideShape("pvp"), text: times(timesHuman) },
        ];
  return {
    label: experienceNotes(lang, tier).join(" "),
    parts: [{ name: t(lang, "hero.fights") }, ...camps],
  };
}

function forceFact(lang: Lang, from: number, to: number): Fact {
  const name = t(lang, "hero.force");
  return changeFact(lang, formatCount(from, lang), formatCount(to, lang), { name });
}

interface Growth {
  readonly hero: HeroId;
  readonly from: OwnedHero;
  readonly to: OwnedHero;
}

function slotGains(lang: Lang, state: PlayerState, { hero, from, to }: Growth): Fact[] {
  const seen = new Set<StatId>();
  return HERO_SLOTS.filter((slot) => slotFits(hero, slot)).flatMap((slot) => {
    const now = slotBonusWith(state, slot, hero, from);
    const later = slotBonusWith(state, slot, hero, to)?.counted ?? 0;
    if (now === null) return [];
    const { stat, counted: percent } = now;
    if (seen.has(stat) || percent === later) return [];
    seen.add(stat);
    const [a, b] = [bonusText(lang, stat, percent), signedPercent(lang, later)];
    const label = fillText(t(lang, "hero.becomes"), { a, b });
    return [statFact(label, stat, signedPercent(lang, percent), b)];
  });
}

export function starGains(lang: Lang, state: PlayerState, hero: HeroId, owned: OwnedHero): Fact[] {
  const next = withStar(owned);
  return [
    forceFact(lang, heroPower(hero, owned), heroPower(hero, next)),
    ...slotGains(lang, state, { hero, from: owned, to: next }),
  ];
}

export function starGauges(
  lang: Lang,
  heroes: Heroes,
  hero: HeroId,
  cost: StarCost,
): readonly GaugeFact[] {
  const rows = [
    [heroes.cells[hero], cost.cells, "heroCells", "hero.cellsOf"],
    [heroes.amber, cost.amber, "amber", "hero.amber"],
  ] as const;
  return rows.map(([now, max, icon, key]) => ({
    fact: {
      label: fillText(t(lang, key), {
        n: key === "hero.amber" ? outOf(lang, now, max) : formatCount(now, lang),
        max: formatCount(max, lang),
      }),
      parts: [{ icon: line(icon), text: outOf(lang, now, max) }],
    },
    now,
    max,
  }));
}

export function starMissing(lang: Lang, heroes: Heroes, hero: HeroId, cost: StarCost): Fact[] {
  const cells = cost.cells - heroes.cells[hero];
  const amber = cost.amber - heroes.amber;
  const n = (value: number): string => formatCount(value, lang);
  const missingCells: Fact = {
    label: fillText(t(lang, "hero.gotCells"), { n: n(cells), name: heroName(lang, hero) }),
    parts: [{ icon: line("heroCells"), text: n(cells) }],
  };
  const missingAmber: Fact = {
    label: fillText(t(lang, "hero.amber"), { n: n(amber) }),
    parts: [{ icon: line("amber"), text: n(amber) }],
  };
  return [...(cells > 0 ? [missingCells] : []), ...(amber > 0 ? [missingAmber] : [])];
}

export function levelsGained(lang: Lang, levels: number): Fact {
  return {
    label: `${t(lang, "label.level")} ${signed(lang, levels)}`,
    parts: [{ icon: line("levelUp"), text: signed(lang, levels) }],
  };
}
