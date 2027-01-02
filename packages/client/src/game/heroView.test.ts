import { createPlayer, heroSlotBonusIn } from "@o27/core";
import { chestChances } from "@o27/core/hero-page";
import type { PlayerState } from "@o27/core";
import { BALANCE, HERO_IDS, HERO_RARITIES } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HeroSheetBody } from "../ui/HeroSheetBody";
import { growing, grown, spy } from "../ui/heroGrowth.fixture";
import {
  chancePercent,
  collectionCount,
  collectionShelves,
  heroImage,
  heroMedalImage,
  openingImages,
} from "./heroView";
import { bonusText, heroBonusText } from "./statFacts";
import { slotBonusFact } from "./heroFacts";
import { placeBonusFact } from "./placeBonus.fixture";

const idle = (): void => undefined;

describe("les pages des héros rangent et écrivent, sans calculer (ADR 0139)", () => {
  it("plusieurs coffres : les médaillons du bilan sont préchargés ; un seul : non (ADR 0185)", () => {
    const heroes = ["heros-ammonite", "heros-limule", "heros-ammonite"] as const;
    const images = openingImages(heroes);
    expect(images).toHaveLength(5);
    for (const hero of heroes)
      expect(images).toEqual(expect.arrayContaining([heroImage(hero), heroMedalImage(hero)]));
    expect(openingImages(["heros-limule"])).toEqual([
      "/heros/capsule-oeufs-ouverte.webp",
      heroImage("heros-limule"),
    ]);
  });

  it("la collection va du Mythique au Commun et compte tous les héros", () => {
    const shelves = collectionShelves(createPlayer(1, 0, 1000).heroes);
    expect(shelves.map((shelf) => shelf.rarity)).toEqual([...HERO_RARITIES].reverse());
    expect(shelves.flatMap((shelf) => shelf.heroes).sort()).toEqual([...HERO_IDS].sort());
    expect(collectionCount(createPlayer(1, 0, 1000).heroes)).toEqual({
      found: 0,
      all: HERO_IDS.length,
    });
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
    const state = growing({ owned: { "heros-limule": grown(1) } });
    expect(slotBonusFact("fr", state, "heros-limule", "defense")).toBeNull();
    expect(slotBonusFact("fr", state, "heros-limule", "offense")).not.toBeNull();
  });

  it("chaque héros a la vignette de son médaillon, une petite copie qui existe", () => {
    const medals = Object.keys(import.meta.glob("../../public/heros/medaillon/*.webp"));
    for (const hero of HERO_IDS) {
      expect(heroMedalImage(hero)).toBe(`/heros/medaillon/${hero}.webp`);
      expect(medals).toContain(`../../public${heroMedalImage(hero)}`);
    }
  });

  it("chaque héros a sa gravure", () => {
    expect(heroImage("heros-limule")).toBe("/heros/heros-limule.webp");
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

  it("une force garde toujours un dixième, jamais plus que ce que le moteur donne", () => {
    expect(heroBonusText("fr", "attack", 1089)).toBe("Attaque +10,8\u00a0%");
    expect(heroBonusText("en", "attack", 1000)).toBe("Attack +10.0%");
    expect(heroBonusText("fr", "travelTime", -1229)).toMatch(/−12,2\u00a0%$/);
    expect(heroBonusText("fr", "attack", 29)).toBe("Attaque +0,2\u00a0%");
  });

  it("la recherche de la place renforce le chiffre ; c'est le moteur qui le donne", () => {
    const strong = seated(BALANCE.research.bonusAnchorLevel);
    const real = heroSlotBonusIn(strong, "offense");
    expect(real).not.toBeNull();
    expect(placeBonusFact("fr", strong, "offense")?.label).toBe(
      heroBonusText("fr", "attack", real?.hundredths ?? 0),
    );
    expect(real?.hundredths ?? 0).toBeGreaterThan(
      heroSlotBonusIn(seated(0), "offense")?.hundredths ?? 0,
    );
  });

  it("la fiche dit le même bonus que l'équipe, recherches, Symbiosome et plafond compris", () => {
    const hero = "heros-mosasaure";
    const base = growing({ owned: { [hero]: grown(10), "heros-archelon": grown(9) } });
    const state = {
      ...base,
      evolutions: { ...base.evolutions, ferocity: 10 },
      organelles: { ...base.organelles, symbiosome: 10 },
    };
    const high = growing({ owned: { [hero]: grown(30, 5), "heros-archelon": grown(9) } });
    for (const one of [state, high]) {
      const seat = { ...one, heroes: { ...one.heroes, offense: hero, defense: null } } as const;
      const team = placeBonusFact("fr", seat, "offense");
      expect(slotBonusFact("fr", seat, hero, "offense")).toEqual(team);
      expect(slotBonusFact("fr", one, hero, "offense")).toEqual(team);
      const sheet = renderToStaticMarkup(
        createElement(HeroSheetBody, {
          state: seat,
          lang: "fr",
          hero,
          send: spy(false).send,
          onChests: idle,
        }),
      );
      expect(sheet).toContain(team?.label);
    }
    expect(slotBonusFact("fr", state, hero, "offense")?.label).toBe("Attaque +17,7\u00a0%");
  });

  it("une place vide ne dit rien", () => {
    expect(placeBonusFact("fr", seated(0), "defense")).toBeNull();
  });
});
