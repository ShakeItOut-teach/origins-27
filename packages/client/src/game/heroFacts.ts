/**
 * L'onglet Héros en icônes et en chiffres (G-60, « en règle générale ») : chaque phrase devient un
 * fait, une icône et son chiffre à l'écran, la phrase gardée pour les lecteurs d'écran. Rien n'est
 * calculé ici : les chiffres viennent du moteur, comme dans `heroView.ts`. Restent écrits les noms
 * des héros, ceux des raretés (le nom double la couleur, G-57), les quêtes à faire et les boutons
 * d'action (un verbe, G-14).
 */
import {
  chestChances,
  chestsToGuaranteed,
  chestsToLegendary,
  heroSlotBonus,
  heroSlotBonusIn,
} from "@o27/core";
import type { Heroes, OwnedHero, PlayerState } from "@o27/core";
import {
  CHEST_RANKS,
  HEROES,
  HERO_SLOTS,
  HERO_SLOT_KEYS,
  RESOURCE_IDS,
  SEASON_DAYS,
} from "@o27/data";
import type { HeroId, HeroRole, HeroSlot, StatId, TextKey } from "@o27/data";
import { factIcons, legendOf, levelOf, line, percent, signed } from "./facts";
import type { Fact, FactIcon, FactLine, LegendEntry, LegendWords } from "./facts";
import type { ChestLoot } from "./chestLoot";
import type { Reveal } from "./heroReveal";
import type { RevealSummary } from "./heroReveal";
import { awayFact } from "./heroAway";
import { bonusText, chancePercent, heroName, preyFor, rarityName, slotFits } from "./heroView";
import { signedPercent } from "./researchTree";
import { statFact } from "./statFacts";
import { fillText, formatAway, formatCount, pluralForm, translate } from "./text";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

const t = (lang: Lang, key: TextKey): string => translate(lang, key);

/** « 12 / 100 » : un compte sur un total, le signe pris aux textes. */
export function countOf(lang: Lang, n: number, max: number): string {
  return fillText(t(lang, "hero.progress"), { n, max });
}

/** L'icône d'une place : l'attaque pour l'offensive, la tour pour la défensive. */
const SLOT_LINES = {
  offense: "attack",
  defense: "defense",
} as const satisfies Readonly<Record<HeroSlot, FactLine>>;

export function slotLine(slot: HeroSlot): FactLine {
  return SLOT_LINES[slot];
}

/** Les icônes du rôle d'un héros : ce qu'il fait (G-04, « le pictogramme dit le rôle »). */
const ROLE_ICONS: Readonly<Record<HeroRole, readonly FactLine[]>> = {
  attack: ["attack"],
  defense: ["defense"],
  mixed: ["attack", "defense"],
  movement: ["route"],
};

/** La place, en icône ; son nom pour les lecteurs d'écran. */
export function slotFact(lang: Lang, slot: HeroSlot): Fact {
  return { label: t(lang, HERO_SLOT_KEYS[slot]), parts: [{ icon: line(slotLine(slot)) }] };
}

/** Le rôle d'un héros, en icônes. */
export function roleFact(lang: Lang, hero: HeroId): Fact {
  const role = HEROES.heroes[hero].role;
  return {
    label: t(lang, `heroRole.${role}`),
    parts: ROLE_ICONS[role].map((name) => ({ icon: line(name) })),
  };
}

/** Le niveau en pilule (G-06) ; avec le plus haut, « 3/20 ». */
export function levelFact(lang: Lang, level: number, max?: number): Fact {
  if (max === undefined) {
    return { label: fillText(t(lang, "hero.levelLabel"), { n: level }), parts: [{ level }] };
  }
  return {
    label: fillText(t(lang, "hero.levelOfLabel"), { n: level, max }),
    parts: [levelOf(lang, level, max)],
  };
}

/** Un bonus : l'icône de ce qu'il touche et son pour cent signé. */
export function bonusFact(lang: Lang, stat: StatId, percent: number): Fact {
  return statFact(bonusText(lang, stat, percent), stat, signedPercent(lang, percent));
}

/** Ce que donne vraiment le héros en place (le moteur le plafonne) ; rien si elle est libre. */
export function placeBonusFact(lang: Lang, state: PlayerState, slot: HeroSlot): Fact | null {
  const bonus = heroSlotBonusIn(state, slot);
  return bonus === null ? null : bonusFact(lang, bonus.stat, bonus.counted);
}

/** Ce que ce héros donnerait à cette place ; rien si elle ne le prend pas. */
export function slotBonusFact(
  lang: Lang,
  hero: HeroId,
  owned: OwnedHero,
  slot: HeroSlot,
): Fact | null {
  if (!slotFits(hero, slot)) return null;
  const bonus = heroSlotBonus(hero, owned, slot);
  return bonusFact(lang, bonus.stat, bonus.percent);
}

/** Le bonus propre du héros, tant qu'il tient une place : ce qu'il touche et son chiffre. */
export function uniqueBonusFact(lang: Lang, hero: HeroId): Fact {
  const { stat, percent } = HEROES.heroes[hero].unique;
  const bonus = bonusFact(lang, stat, percent);
  return { ...bonus, label: fillText(t(lang, "hero.uniqueLabel"), { bonus: bonus.label }) };
}

/** Le bonus propre, précédé de la couronne. */
export function uniqueFact(lang: Lang, hero: HeroId): Fact {
  const bonus = uniqueBonusFact(lang, hero);
  return { ...bonus, parts: [{ icon: line("unique") }, ...bonus.parts] };
}

/** Ce qui manque d'ambre pour le niveau suivant (en corail), et ce niveau. */
export function amberMissingFact(lang: Lang, missing: number, level: number): Fact {
  return {
    label: fillText(t(lang, "hero.amberMissing"), { n: formatCount(missing, lang), level }),
    parts: [
      { icon: line("amber"), text: signed(lang, -missing) },
      { icon: line("levelUp"), level },
    ],
  };
}

/** Dévorer : la part de la force du dévoré que ce héros garde. */
export function devourFact(lang: Lang, hero: HeroId): Fact {
  return {
    label: fillText(t(lang, "hero.devourNote"), {
      name: heroName(lang, hero),
      n: HEROES.devourPercent,
    }),
    parts: [{ text: percent(lang, HEROES.devourPercent) }],
  };
}

/** D'où sort un héros pas encore trouvé : entier, ou par lot de cellules, ses chances par coffre. */
export function chanceFacts(lang: Lang, hero: HeroId): Fact[] {
  const chance = chestChances().find((one) => one.rarity === HEROES.heroes[hero].rarity);
  const head = chancesHeadFacts(lang);
  const whole = chancePercent(lang, chance?.wholePpm ?? 0);
  const cells = chancePercent(lang, chance?.cellsPpm ?? 0);
  return [
    {
      label: fillText(t(lang, "hero.chanceWholeLine"), { p: whole }),
      parts: [...head.whole.parts, { text: whole }],
    },
    {
      label: fillText(t(lang, "hero.chanceCellsLine"), { ...cellsRange(), p: cells }),
      parts: [...head.cells.parts, { text: cells }],
    },
  ];
}

/** Les héros trouvés, sur tous : la porte de la collection. */
export function collectionFact(lang: Lang, found: number, all: number): Fact {
  return {
    label: fillText(t(lang, `hero.collectionCount.${pluralForm(found, lang)}`), {
      n: found,
      max: all,
    }),
    parts: [{ icon: line("heroes"), text: countOf(lang, found, all) }],
  };
}

/** L'ambre qu'on a. */
export function amberFact(lang: Lang, amber: number): Fact {
  return {
    label: fillText(t(lang, "hero.amber"), { n: formatCount(amber, lang) }),
    parts: [{ icon: line("amber"), text: formatCount(amber, lang) }],
  };
}

/** Les cellules réunies vers un héros, sur ce qu'il faut. */
export function cellsFact(lang: Lang, n: number, max: number): Fact {
  return {
    label: fillText(t(lang, "hero.cellsOf"), { n, max }),
    parts: [{ icon: line("heroCells"), text: countOf(lang, n, max) }],
  };
}

/** Combien de coffres attendent, accordé au nombre. */
export function chestsFact(lang: Lang, chests: number): Fact {
  const key: TextKey =
    chests === 0 ? "hero.chestsNone" : chests === 1 ? "hero.chestsOne" : "hero.chestsMany";
  return {
    label: fillText(t(lang, key), { n: chests }),
    parts: [{ icon: line("chest"), text: formatCount(chests, lang) }],
  };
}

/** Un garanti : la rosette, la rareté promise (son nom), et dans combien de coffres au plus. */
function guaranteedFact(lang: Lang, rarity: string, left: number, one: TextKey, many: TextKey) {
  return {
    label: left === 1 ? t(lang, one) : fillText(t(lang, many), { n: left }),
    parts: [{ icon: line("guaranteed"), name: rarity, text: formatCount(left, lang) }],
  } satisfies Fact;
}

/** Les deux garantis : le Peu commun ou mieux (hors arrivée), puis le Légendaire ou mieux. */
export function guaranteedFacts(lang: Lang, heroes: Heroes): Fact[] {
  const legendary = guaranteedFact(
    lang,
    rarityName(lang, "legendary"),
    chestsToLegendary(heroes),
    "hero.legendaryOne",
    "hero.legendaryMany",
  );
  if (heroes.arrival > 0) return [legendary];
  const uncommon = guaranteedFact(
    lang,
    rarityName(lang, "uncommon"),
    chestsToGuaranteed(heroes),
    "hero.guaranteedOne",
    "hero.guaranteedMany",
  );
  return [uncommon, legendary];
}

/**
 * Le nom lu d'un nombre de coffres, écrit pour ce nombre (G-35) : le chiffre vient des données,
 * jamais du texte (B-24).
 */
export function chestsLabel(lang: Lang, key: "hero.taskChest" | "hero.tasksBonus", n: number) {
  return fillText(translate(lang, `${key}.${pluralForm(n, lang)}`), { n: formatCount(n, lang) });
}

/** Le coffre que donne une quête du jour. */
export function taskChestFact(lang: Lang): Fact {
  return {
    label: chestsLabel(lang, "hero.taskChest", HEROES.daily.perQuest),
    parts: [{ icon: line("chest"), text: formatCount(HEROES.daily.perQuest, lang) }],
  };
}

/** Une quête dont le coffre est pris. */
export function takenFact(lang: Lang): Fact {
  return { label: t(lang, "hero.tookChest"), parts: [{ icon: line("done") }] };
}

/** Le coffre de plus : les quêtes faites sur toutes, puis un coffre de plus. */
export function bonusChestFact(lang: Lang, done: number, all: number): Fact {
  return {
    label: chestsLabel(lang, "hero.tasksBonus", HEROES.daily.allDone),
    parts: [
      { icon: line("done"), text: countOf(lang, done, all) },
      { icon: line("then") },
      { icon: line("chest"), text: signed(lang, HEROES.daily.allDone) },
    ],
  };
}

/** Le temps qui reste avant les nouvelles quêtes. */
export function renewFact(lang: Lang, ms: number): Fact {
  const away = formatAway(ms, lang);
  return {
    label: fillText(t(lang, "hero.renewsIn"), { t: away }),
    parts: [{ icon: line("time"), text: away }],
  };
}

/** Les cellules d'un lot : du coffre courant au coffre exceptionnel, lues dans les données. */
export function cellsRange(): { readonly min: number; readonly max: number } {
  const counts = CHEST_RANKS.map((rank) => HEROES.chestRanks[rank].essences);
  return { min: Math.min(...counts), max: Math.max(...counts) };
}

/** Les chances d'un coffre : un héros entier, ou un lot de ses cellules (selon le rang). */
export function chancesHeadFacts(lang: Lang): { readonly whole: Fact; readonly cells: Fact } {
  const range = cellsRange();
  return {
    whole: { label: t(lang, "hero.chancesWhole"), parts: [{ icon: line("heroes") }] },
    cells: {
      label: fillText(t(lang, "hero.chancesCells"), range),
      parts: [{ icon: line("heroCells"), text: fillText(t(lang, "hero.cellsRange"), range) }],
    },
  };
}

/** Le numéro d'un coffre ouvert, sur le nombre ouvert d'un coup. */
export function capsuleFact(lang: Lang, n: number, max: number, arrival: boolean): Fact {
  return {
    label: fillText(t(lang, arrival ? "hero.capsuleArrival" : "hero.capsuleOf"), { n, max }),
    parts: [{ icon: line("chest"), text: countOf(lang, n, max) }],
  };
}

/** Le rang d'un coffre, de 1 (courant) à 4 (exceptionnel). */
function rankFact(lang: Lang, reveal: Reveal): Fact {
  const n = CHEST_RANKS.indexOf(reveal.rank) + 1;
  return {
    label: fillText(t(lang, "hero.rankLine"), { n, max: CHEST_RANKS.length }),
    parts: [{ icon: line("rank"), text: String(n) }],
  };
}

/** Ce qu'un coffre a fait pour son héros : nouveau, une étoile, de l'ambre, des cellules. */
function heroGainFact(lang: Lang, reveal: Reveal): Fact[] {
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
      // Des cellules qui reforment un héros déjà là : une étoile, ou de l'ambre s'il les a
      // toutes, comme le bilan ; « vous rejoint » ne se dit que d'un héros nouveau.
      if (reveal.amber > 0) return [cells, amber];
      if (reveal.stars > 0) return [cells, star];
      return [{ ...cells, label: fillText(t(lang, "hero.formed"), { name }) }, fresh];
    case "cells":
      return [cells, cellsFact(lang, reveal.gathered, reveal.need)];
  }
}

/** La carte retournée : le gain du héros, le rang du coffre, ses accélérateurs, le garanti. */
export function revealFacts(lang: Lang, reveal: Reveal): Fact[] {
  const boosts: Fact[] =
    reveal.boosts > 0
      ? [
          {
            label: fillText(t(lang, "hero.boostsLine"), { n: reveal.boosts }),
            parts: [{ icon: line("boost"), text: signed(lang, reveal.boosts) }],
          },
        ]
      : [];
  const guaranteed: Fact[] = reveal.guaranteed
    ? [{ label: t(lang, "hero.guaranteedHit"), parts: [{ icon: line("guaranteed") }] }]
    : [];
  return [...heroGainFact(lang, reveal), rankFact(lang, reveal), ...boosts, ...guaranteed];
}

/** Le bilan d'une ouverture : les étoiles, les cellules, l'ambre et les accélérateurs gagnés. */
export function summaryFacts(lang: Lang, summary: RevealSummary): Fact[] {
  const rows: readonly (readonly [number, FactLine, TextKey])[] = [
    [summary.newHeroes.length, "heroes", "hero.summaryHeroes"],
    [summary.stars, "star", "hero.summaryStars"],
    [summary.cells, "heroCells", "hero.summaryCells"],
    [summary.amber, "amber", "hero.summaryAmber"],
    [summary.boosts, "boost", "hero.boostsLine"],
  ];
  return rows
    .filter(([n]) => n > 0)
    .map(([n, name, key]) => ({
      label: fillText(t(lang, key), { n }),
      parts: [{ icon: line(name), text: signed(lang, n) }],
    }));
}

/** Ce que dit la légende des héros pour une place et pour un héros (le sens ne change pas). */
export const HERO_WORDS: LegendWords = {
  attack: "legend.slotOffense",
  defense: "legend.slotDefense",
  heroes: "legend.heroesFound",
};

/** La légende d'un écran des héros : chaque icône vue, une fois, et rien d'autre. */
export function heroLegend(
  lang: Lang,
  facts: readonly Fact[],
  extra: readonly FactIcon[] = [],
): LegendEntry[] {
  return legendOf(lang, [...factIcons(facts), ...extra], (key) => t(lang, key), HERO_WORDS);
}

/** Ce que montre la page d'arrivée des héros (équipe, coffres, quêtes), pour sa légende. */
export function homeLegend(lang: Lang, state: PlayerState, taken: ChestLoot | null): LegendEntry[] {
  const facts: Fact[] = [];
  const extra: FactIcon[] = [];
  for (const slot of HERO_SLOTS) {
    facts.push(slotFact(lang, slot));
    const hero = state.heroes[slot];
    const owned = hero === null ? undefined : state.heroes.owned[hero];
    if (owned === undefined) continue;
    facts.push(levelFact(lang, owned.level));
    extra.push(line("star"));
    const bonus = placeBonusFact(lang, state, slot);
    if (bonus !== null) facts.push(bonus);
    const away = hero === null ? null : awayFact(lang, state, hero);
    if (away !== null) facts.push(away);
  }
  facts.push(collectionFact(lang, 0, 0));
  if (isVisible("heroGrowth", state.tier)) facts.push(amberFact(lang, state.heroes.amber));
  facts.push(chestsFact(lang, state.heroes.chests), ...guaranteedFacts(lang, state.heroes));
  const head = chancesHeadFacts(lang);
  extra.push(line("list"));
  facts.push(head.whole, head.cells);
  const quests = isVisible("dailyQuests", state.tier) ? state.quests : null;
  if (quests !== null) {
    facts.push(taskChestFact(lang), bonusChestFact(lang, 0, 0), renewFact(lang, 0));
    if (taken !== null) {
      extra.push(...RESOURCE_IDS.filter((id) => taken[id] > 0).map(line));
    }
  }
  return heroLegend(lang, facts, extra);
}

/** Ce qui se dit en phrases sous la légende de la page d'arrivée : les règles des coffres. */
export function homeNotes(lang: Lang, state: PlayerState): string[] {
  const growth = isVisible("heroGrowth", state.tier);
  const quests = isVisible("dailyQuests", state.tier);
  const keys: TextKey[] = [
    "hero.chestsNote",
    ...(state.heroes.arrival > 0 ? (["hero.arrival"] as const) : []),
    "hero.chestRule",
    ...(growth ? (["hero.helpLevel", "hero.helpDevour"] as const) : []),
    quests ? "hero.helpRare" : "hero.helpRareEarly",
    ...(quests ? (["hero.challengeNote"] as const) : []),
    "hero.season",
  ];
  return keys.map((key) =>
    fillText(t(lang, key), { n: key === "hero.season" ? SEASON_DAYS : HEROES.devourPercent }),
  );
}

/** Ce que montre la fiche d'un héros à chaque étape, pour sa légende : rien qui n'y soit pas. */
export function sheetLegend(
  lang: Lang,
  state: PlayerState,
  hero: HeroId,
  step: "hero" | "pick" | "preview",
  eaten: HeroId | null,
): LegendEntry[] {
  const owned = state.heroes.owned[hero];
  if (step !== "hero") {
    const facts: Fact[] = [devourFact(lang, hero), levelFact(lang, 1)];
    if (step === "preview" && eaten !== null && owned !== undefined) {
      for (const slot of HERO_SLOTS) {
        const bonus = slotBonusFact(lang, hero, owned, slot);
        if (bonus !== null) facts.push(bonus);
      }
    }
    const extra: FactIcon[] =
      step === "preview" ? [line("devour"), line("then")] : [line("devour")];
    return heroLegend(lang, facts, extra);
  }
  const facts: Fact[] = [roleFact(lang, hero)];
  if (owned === undefined) {
    const cells = state.heroes.cells[hero];
    facts.push(...chanceFacts(lang, hero), cellsFact(lang, cells, cells));
    return heroLegend(lang, facts);
  }
  facts.push(levelFact(lang, owned.level, HEROES.maxLevel));
  for (const slot of HERO_SLOTS) {
    facts.push(slotFact(lang, slot));
    const bonus = slotBonusFact(lang, hero, owned, slot);
    if (bonus !== null) facts.push(bonus);
  }
  facts.push(uniqueFact(lang, hero), cellsFact(lang, 0, 0));
  const extra: FactIcon[] = [line("star")];
  if (HERO_SLOTS.some((slot) => state.heroes[slot] === hero)) extra.push(line("done"));
  if (isVisible("heroGrowth", state.tier)) {
    facts.push(amberMissingFact(lang, 0, owned.level + 1));
    if (preyFor(state.heroes, hero).length > 0) facts.push(devourFact(lang, hero));
    extra.push(line("devour"));
  }
  return heroLegend(lang, facts, extra);
}
