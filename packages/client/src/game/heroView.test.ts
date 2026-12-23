import { chestChances, createPlayer, heroSlotBonusIn } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, HERO_IDS, HERO_RARITIES } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HeroTeam } from "../ui/HeroTeam";
import {
  chancePercent,
  collectionCount,
  collectionShelves,
  heroImage,
  heroMedalImage,
  preyFor,
} from "./heroView";
import { bonusText } from "./statFacts";
import { houseBonusFact, placeBonusFact, slotBonusFact } from "./heroFacts";

const idle = (): void => undefined;

describe("l'onglet Héros range et écrit, sans calculer (ADR 0139)", () => {
  it("la collection va du Mythique au Commun et compte les quatorze héros", () => {
    const shelves = collectionShelves(createPlayer(1, 0, 1000).heroes);
    expect(shelves.map((shelf) => shelf.rarity)).toEqual([...HERO_RARITIES].reverse());
    expect(shelves.flatMap((shelf) => shelf.heroes).sort()).toEqual([...HERO_IDS].sort());
    expect(collectionCount(createPlayer(1, 0, 1000).heroes)).toEqual({ found: 0, all: 14 });
  });

  it("une chance s'écrit en pour cent, à la française comme à l'anglaise", () => {
    expect(chancePercent("fr", 20)).toBe("0,002\u00a0%");
    expect(chancePercent("en", 10_000)).toBe("1%");
    const sum = chestChances().reduce((total, one) => total + one.wholePpm + one.cellsPpm, 0);
    expect(sum).toBe(1_000_000);
  });

  it("un bonus dit sa statistique et son signe", () => {
    expect(bonusText("fr", "attack", 12)).toBe("Attaque +12\u00a0%");
    expect(bonusText("fr", "travelTime", -5)).toMatch(/−5\u00a0%$/);
  });

  it("une place qui ne prend pas le héros ne promet rien", () => {
    const owned = { level: 1, stars: 0, experience: 0 };
    expect(slotBonusFact("fr", "heros-limule", owned, "defense")).toBeNull();
    expect(slotBonusFact("fr", "heros-limule", owned, "offense")).not.toBeNull();
  });

  it("chaque héros a la vignette de son médaillon, une petite copie qui existe", () => {
    const medals = Object.keys(import.meta.glob("../../public/heros/medaillon/*.webp"));
    for (const hero of HERO_IDS) {
      expect(heroMedalImage(hero)).toBe(`/heros/medaillon/${hero}.webp`);
      expect(medals).toContain(`../../public${heroMedalImage(hero)}`);
    }
  });

  it("chaque héros a sa gravure, et on ne dévore ni soi-même, ni un héros aussi rare", () => {
    expect(heroImage("heros-limule")).toBe("/heros/heros-limule.webp");
    const state = createPlayer(1, 0, 1000);
    const grown = { level: 9, stars: 0, experience: 0 };
    const owned = { "heros-limule": grown, "heros-ammonite": grown, "heros-mosasaure": grown };
    const seated = { ...state, heroes: { ...state.heroes, owned } };
    expect(preyFor(seated, "heros-limule")).toEqual([]);
    expect(preyFor(seated, "heros-mosasaure")).toEqual(["heros-ammonite", "heros-limule"]);
  });
});

describe("une place de l'équipe dit la force réelle de son héros", () => {
  const owned = { level: 30, stars: 0, experience: 0 };
  /** Le Limule en attaque, la Férocité à ce niveau. */
  function seated(ferocity: number): PlayerState {
    const state = createPlayer(7, 0, 1000);
    return {
      ...state,
      evolutions: { ...state.evolutions, ferocity },
      heroes: { ...state.heroes, owned: { "heros-limule": owned }, offense: "heros-limule" },
    };
  }

  it("la recherche de la place renforce le chiffre ; c'est le moteur qui le donne", () => {
    const strong = seated(BALANCE.research.bonusAnchorLevel);
    const real = heroSlotBonusIn(strong, "offense");
    expect(real).not.toBeNull();
    expect(placeBonusFact("fr", strong, "offense")?.label).toBe(
      bonusText("fr", "attack", real?.counted ?? 0),
    );
    expect(real?.counted ?? 0).toBeGreaterThan(heroSlotBonusIn(seated(0), "offense")?.counted ?? 0);
  });

  it("une place vide ne dit rien", () => {
    expect(placeBonusFact("fr", seated(0), "defense")).toBeNull();
  });

  it("un héros de mouvement à l'attaque montre aussi le bonus de la maison", () => {
    const at = (symbiosome: number): PlayerState => {
      const state = createPlayer(7, 0, 1000);
      return {
        ...state,
        organelles: { ...state.organelles, symbiosome },
        heroes: {
          ...state.heroes,
          owned: { "heros-ichtyosaure": owned },
          offense: "heros-ichtyosaure",
        },
      };
    };
    const shown = (state: PlayerState) => {
      const props = { state, lang: "fr", help: null } as const;
      const act = { onOpenHero: idle, onCollection: idle, onChests: idle };
      return renderToStaticMarkup(createElement(HeroTeam, { ...props, ...act }));
    };
    const travel = placeBonusFact("fr", at(5), "offense")?.label ?? "";
    expect(travel).toBe(placeBonusFact("fr", at(1), "offense")?.label);
    expect(shown(at(5))).toContain(travel);
    expect(shown(at(5))).toContain("Attaque +4\u00a0%");
    expect(shown(at(1))).toContain(travel);
    expect(shown(at(1))).not.toContain("Attaque +");
    expect(
      houseBonusFact("fr", { ...seated(0), organelles: at(5).organelles }, "offense"),
    ).toBeNull();
    expect(houseBonusFact("fr", at(5), "defense")).toBeNull();
  });
});
