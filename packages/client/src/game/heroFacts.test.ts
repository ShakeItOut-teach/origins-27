import { createPlayer, drawQuests, openHeroChests } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { CHEST_RANKS, HEROES, HERO_IDS } from "@o27/data";
import type { HeroId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { factIcons, line } from "./facts";
import type { Fact } from "./facts";
import {
  bonusChestFact,
  cardFacts,
  cellsRange,
  chancesHeadFacts,
  chanceFacts,
  chestsFact,
  chestsLabel,
  collectionFact,
  collectionLegend,
  homeLegend,
  homeNotes,
  legendaryFact,
  legendaryTicks,
  levelFact,
  renewFact,
  roleFact,
  slotBonusFact,
  summaryFacts,
  uniqueFact,
} from "./heroFacts";
import { cellsFact } from "./heroPurse";
import { sheetLegend } from "./heroGrowthLegend";
import { revealsOf, summaryOf } from "./heroReveal";
import { capsuleFact, revealFacts } from "./revealFacts";
import type { Reveal } from "./heroReveal";
import { translate } from "./text";
import type { Lang } from "./text";

/** Un chiffre, signé ou non, un pour cent, une durée, ou un compte « 3 / 14 ». */
const NUMBER = /^[+−]?[\d\s\u00A0\u202F.,/–]*(\u00A0?%|\s?(min|h|j|d|s))*$/;

/** Ouvre les coffres d'arrivée : des héros, des cellules, de quoi remplir chaque écran. */
function opened(tier: number): { state: PlayerState; reveals: Reveal[] } {
  const base = createPlayer(7, 0, 1000);
  const before = { ...base, tier, quests: tier >= 8 ? drawQuests(base, 0) : null };
  const step = openHeroChests(before, HEROES.openAtOnce);
  if ("error" in step) throw new Error(step.error);
  return { state: step.state, reveals: revealsOf(step.events, before) };
}

function expectOnlyNumbers(facts: readonly Fact[]): void {
  for (const fact of facts) {
    expect(fact.label.trim().length, JSON.stringify(fact)).toBeGreaterThan(0);
    for (const part of fact.parts) {
      if (part.text !== undefined) expect(part.text, fact.label).toMatch(NUMBER);
      if (part.levelShown !== undefined) expect(part.levelShown, fact.label).toMatch(NUMBER);
    }
  }
}

describe("les pages des héros en icônes et en chiffres (G-60)", () => {
  for (const lang of ["fr", "en"] as const satisfies readonly Lang[]) {
    it(`${lang} : à l'écran, des chiffres ; la phrase entière pour les lecteurs d'écran`, () => {
      const { state, reveals } = opened(8);
      const hero = Object.keys(state.heroes.owned)[0] as HeroId;
      const owned = state.heroes.owned[hero];
      expect(owned).toBeDefined();
      if (owned === undefined) return;
      const facts: Fact[] = [
        roleFact(lang, hero),
        levelFact(lang, owned.level),
        levelFact(lang, owned.level, HEROES.maxLevel),
        uniqueFact(lang, hero),
        ...chanceFacts(lang, hero),
        collectionFact(lang, 3, HERO_IDS.length),
        cellsFact(lang, 4, 10),
        chestsFact(lang, 0),
        chestsFact(lang, 1),
        chestsFact(lang, 5),
        legendaryFact(lang, state.heroes),
        bonusChestFact(lang, 2, 3),
        renewFact(lang, 3_600_000),
        capsuleFact(lang, 1, 10, true),
        ...reveals.flatMap((reveal) => revealFacts(lang, reveal)),
        ...summaryFacts(lang, summaryOf(reveals)),
      ];
      const offense = slotBonusFact(lang, state, hero, "offense");
      const defense = slotBonusFact(lang, state, hero, "defense");
      expect(offense !== null || defense !== null).toBe(true);
      for (const bonus of [offense, defense]) if (bonus !== null) facts.push(bonus);
      expectOnlyNumbers(facts);
    });
  }

  it("le lot de cellules d'un coffre va du rang courant au rang exceptionnel, lu dans les données", () => {
    const counts = CHEST_RANKS.map((rank) => HEROES.chestRanks[rank].essences);
    expect(cellsRange()).toEqual({ min: Math.min(...counts), max: Math.max(...counts) });
    const { cells } = chancesHeadFacts("fr");
    expect(cells.parts.at(-1)?.text).toBe(
      `${String(cellsRange().min)}–${String(cellsRange().max)}`,
    );
    expect(cells.label).toContain(String(cellsRange().max));
  });

  it("le nombre de coffres s'accorde : aucun, un, plusieurs", () => {
    const labels = [0, 1, 5].map((n) => chestsFact("fr", n).label);
    expect(new Set(labels).size).toBe(3);
    expect(labels[2]).toContain("5");
  });

  it("le garanti nomme le Légendaire et son nombre de coffres, au singulier au dernier", () => {
    const { every } = HEROES.legendaryGuaranteed;
    const { state } = opened(8);
    const after = (ordinary: number) => ({
      ...state.heroes,
      opened: HEROES.arrivalChests + ordinary,
    });
    expect(legendaryFact("fr", after(0)).parts).toEqual([
      { icon: line("guaranteed"), name: "Légendaire", text: String(every) },
    ]);
    expect(legendaryFact("fr", after(0)).label).toBe(
      `Légendaire ou mieux garanti dans ${String(every)} coffres`,
    );
    expect(legendaryFact("en", after(every - 1)).label).toBe(
      "Legendary or better guaranteed in the next chest",
    );
  });

  it("la barre suit le Légendaire : vide après l'arrivée, à moitié au 25e, vide de nouveau au 50e", () => {
    const { every } = HEROES.legendaryGuaranteed;
    const { state } = opened(8);
    const ticksAt = (ordinary: number) =>
      legendaryTicks({ ...state.heroes, opened: HEROES.arrivalChests + ordinary });
    expect([0, 4, 5, every / 2, every - 1, every].map(ticksAt)).toEqual([0, 0, 1, 5, 9, 0]);
    const born = createPlayer(7, 0, 1000).heroes;
    expect(legendaryTicks(born)).toBeNull();
    expect(legendaryFact("fr", born).parts[0]?.text).toBe(String(HEROES.arrivalChests + every));
  });
});

describe("la légende des héros : chaque icône vue, une fois, rien d'avance (F-03, G-04)", () => {
  it("la page d'arrivée : sans croissance ni quêtes, ni ambre, ni quête dans la légende", () => {
    const { state } = opened(0);
    const ids = homeLegend("fr", state, null).map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("chest");
    expect(ids).not.toContain("amber");
    expect(ids).not.toContain("time");
    expect(state.heroes.offense ?? state.heroes.defense).not.toBeNull();
    expect(ids).not.toContain("star");
    const notes = homeNotes("fr", state);
    expect(notes.every((note) => note.length > 0 && !note.includes("{"))).toBe(true);
  });

  it("au palier le plus haut : l'ambre et les quêtes y entrent, chacune une fois", () => {
    const { state } = opened(8);
    const entries = homeLegend("fr", state, null);
    const ids = entries.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("amber");
    expect(ids).toContain("time");
    expect(entries.every((entry) => entry.text.length > 0)).toBe(true);
    expect(homeNotes("fr", state).length).toBeGreaterThan(homeNotes("fr", opened(0).state).length);
  });

  it("le « ? » du Symbiosome dit que le choisir ici vide son autre place", () => {
    const { state } = opened(8);
    const one = { level: 3, stars: 0, experience: 0 };
    const owned = { "heros-limule": one, "heros-tiktaalik": one, "heros-ammonite": one };
    const said = (places: Partial<PlayerState["heroes"]>): string => {
      const heroes = { ...state.heroes, owned, offense: null, defense: null, ...places };
      const entries = homeLegend("fr", { ...state, heroes }, null);
      const ids = entries.map((entry) => entry.id);
      expect(new Set(ids).size).toBe(ids.length);
      const icons = entries.flatMap(({ icon }) => (icon?.kind === "line" ? [icon.name] : []));
      expect(new Set(icons).size).toBe(icons.length);
      return entries.map((entry) => entry.text).join("\n");
    };
    const guards = translate("fr", "legend.heroGuards");
    const leads = translate("fr", "legend.heroLeads");
    expect(said({ defense: "heros-tiktaalik" })).toContain(guards);
    expect(said({ defense: "heros-tiktaalik" })).not.toContain(leads);
    expect(said({ offense: "heros-tiktaalik" })).toContain(leads);
    expect(said({ offense: "heros-tiktaalik" })).not.toContain(guards);
    const plain = said({});
    expect(plain).not.toContain(guards);
    expect(plain).not.toContain(leads);
  });

  it("la légende nomme l'énergie du coffre pris", () => {
    const { state } = opened(8);
    const taken = { sugar: 0, bricks: 0, proteins: 0, energy: 2, boosts: 0 };
    const words = homeLegend("fr", state, taken).map((entry) => entry.text);
    expect(words).toContain("Énergie");
    expect(homeLegend("fr", state, null).map((entry) => entry.text)).not.toContain("Énergie");
  });

  it("la fiche d'un héros : sa légende suit l'étape, sans doublon", () => {
    const { state: found } = opened(8);
    const hero: HeroId = "heros-mosasaure";
    const grown = { level: 9, stars: 0, experience: 0 };
    const owned: PlayerState["heroes"]["owned"] = { [hero]: grown, "heros-limule": grown };
    const state = { ...found, heroes: { ...found.heroes, owned } };
    const missing = HERO_IDS.find((id) => state.heroes.owned[id] === undefined);
    for (const step of ["hero", "pick", "preview"] as const) {
      const ids = sheetLegend("fr", state, hero, step, hero).map((entry) => entry.id);
      expect(new Set(ids).size, step).toBe(ids.length);
      expect(ids.includes("devour"), step).toBe(step !== "pick");
    }
    expect(missing).toBeDefined();
    if (missing === undefined) return;
    const unknown = sheetLegend("fr", state, missing, "hero", null).map((entry) => entry.id);
    expect(unknown).toContain("heroCells");
    expect(unknown).not.toContain("devour");
    const early = sheetLegend("fr", { ...state, tier: 0 }, hero, "hero", null).map(
      (entry) => entry.id,
    );
    expect(early).not.toContain("amber");
    expect(early).not.toContain("devour");
    expect(early).not.toContain("star");
  });

  it("des essences sans but encore : la carte d'un héros à vous n'en compte pas (F-03)", () => {
    const hero: HeroId = "heros-limule";
    const { state } = opened(0);
    const cells = { ...state.heroes.cells, [hero]: 3 };
    const card = (tier: number, found: boolean) => {
      const owned = found ? { [hero]: { level: 1, stars: 0, experience: 0 } } : {};
      const heroes = { ...state.heroes, cells, owned };
      return factIcons(cardFacts("fr", { ...state, tier, heroes }, hero));
    };
    expect(card(HEROES.growTier - 1, true)).not.toContainEqual(line("heroCells"));
    expect(card(HEROES.growTier, true)).toContainEqual(line("heroCells"));
    expect(card(0, false)).toContainEqual(line("heroCells"));
    expect(translate("fr", "legend.heroCells")).not.toContain("étoile");
    expect(translate("en", "legend.heroCells")).not.toContain("star");
  });

  it("la légende nomme le cadenas tant qu'un héros manque, et plus ensuite", () => {
    const { state } = opened(8);
    const entire = Object.fromEntries(
      HERO_IDS.map((id) => [id, { level: 1, stars: 0, experience: 0 }]),
    );
    const all = { ...state, heroes: { ...state.heroes, owned: entire } };
    const missing = HERO_IDS.find((id) => state.heroes.owned[id] === undefined);
    if (missing === undefined) throw new Error("un héros manquant attendu");
    const locked = (entries: readonly { readonly id: string }[]): boolean =>
      entries.some(({ id }) => id === "lock");
    expect(locked(collectionLegend("fr", state))).toBe(true);
    expect(locked(collectionLegend("fr", all))).toBe(false);
    expect(locked(sheetLegend("fr", state, missing, "hero", null))).toBe(true);
    expect(locked(sheetLegend("fr", all, missing, "hero", null))).toBe(false);
  });

  it("un héros de récolte : la légende dit la récolte dans l'océan", () => {
    const { state } = opened(8);
    const hero = "heros-ichtyosaure" as const;
    const owned = { ...state.heroes.owned, [hero]: { level: 1, stars: 0, experience: 0 } };
    const swimming = { ...state, heroes: { ...state.heroes, owned } };
    const words = sheetLegend("fr", swimming, hero, "hero", null).map((entry) => entry.text);
    expect(words).toContain("Récolte dans l’océan");
    expect(words).not.toContain("Récolte rentrée");
  });

  it("le nombre de coffres et de héros : la phrase suit le nombre, lu dans les données (G-35, B-24)", () => {
    expect(chestsLabel("fr", "hero.taskChest", 1)).toBe("Un coffre de héros");
    expect(chestsLabel("fr", "hero.taskChest", 2)).toBe("2 coffres de héros");
    expect(chestsLabel("en", "hero.tasksBonus", 3)).toBe("All done: 3 more chests");
    expect(chestsLabel("en", "hero.taskChest", HEROES.daily.perQuest)).toContain("chest");
    expect(collectionFact("en", 1, HERO_IDS.length).label).toBe(
      `1 hero out of ${String(HERO_IDS.length)}`,
    );
    expect(collectionFact("en", 2, HERO_IDS.length).label).toBe(
      `2 heroes out of ${String(HERO_IDS.length)}`,
    );
  });
});
