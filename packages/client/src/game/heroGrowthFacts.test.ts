import { heroPower, starUpCost } from "@o27/core";
import { BALANCE, HEROES, HERO_IDS } from "@o27/data";
import type { HeroId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { growing, grown, rich } from "../ui/heroGrowth.fixture";
import { factIcons, sideShape } from "./facts";
import type { Fact } from "./facts";
import { placeBonusFact } from "./placeBonus.fixture";
import {
  experienceGauge,
  experienceNotes,
  sourcesFact,
  starGains,
  starGauges,
  starMissing,
} from "./heroGrowthFacts";
import { fillText, translate } from "./text";

const DUEL = BALANCE.rivals.versus.tier;

describe("l'expérience d'un héros (ADR 0173)", () => {
  it("la jauge donne ce qu'il a et ce qu'il faut ; au plus haut niveau, plus de jauge", () => {
    const gauge = experienceGauge("fr", grown(1, 0, 1234));
    expect(gauge?.now).toBe(1234);
    expect(gauge?.max).toBe(HEROES.experience.firstLevel);
    expect(gauge?.fact.label).toContain("niveau 2");
    expect(experienceGauge("fr", grown(HEROES.maxLevel))).toBeNull();
  });

  it("dit que les espèces humaines comptent plus, seulement quand on peut les attaquer (F-03)", () => {
    const human = String(HEROES.experience.timesHuman);
    const before = sourcesFact("fr", DUEL - 1);
    expect(factIcons([before])).toEqual([]);
    expect(before.label).not.toContain("humaine");
    const after = sourcesFact("fr", DUEL);
    expect(factIcons([after])).toEqual([sideShape("pve"), sideShape("pvp")]);
    expect(after.parts.at(-1)?.text).toBe(`×${human}`);
    expect(after.label).toContain(`${human} fois plus`);
  });

  it("dit que seule la première défense du jour compte ×10 contre la même espèce (T1-H8)", () => {
    const [fr, en] = (["fr", "en"] as const).map((lang) => experienceNotes(lang, DUEL).at(-1));
    expect(fr).toContain("seule la première défense compte");
    expect(en).toContain("only the first defence counts");
  });

  it("ne parle du Léviathan qu'au palier qui l'amène (F-03)", () => {
    expect(experienceNotes("fr", 8).join()).not.toContain("Léviathan");
    expect(experienceNotes("fr", 9).join()).toContain("Léviathan");
  });

  it("le Léviathan se dit en une phrase entière, prise aux textes", () => {
    const n = HEROES.experience.timesLeviathan;
    for (const lang of ["fr", "en"] as const)
      expect(experienceNotes(lang, 9).at(-1)).toBe(
        fillText(translate(lang, "hero.helpLeviathan"), { n }),
      );
    expect(experienceNotes("fr", 9).at(-1)).toBe(
      `Le premier Léviathan vaincu ou repoussé de la journée donne ${String(n)} fois plus d’expérience. Les suivants n’en donnent pas, une défaite non plus.`,
    );
  });
});

describe("ce qu'une étoile change (ADR 0173)", () => {
  it("la force affichée monte à chaque étoile, pour chaque héros et chaque niveau", () => {
    for (const hero of HERO_IDS)
      for (const level of [1, 2, 9, HEROES.maxLevel])
        for (let stars = 0; stars < HEROES.maxStars; stars++) {
          const [force] = starGains("fr", growing({}), hero, grown(level, stars));
          const after = String(heroPower(hero, grown(level, stars + 1)));
          expect(force?.parts).toHaveLength(2);
          expect(force?.parts[1]?.text, `${hero} ${String(level)}`).toBe(after);
        }
  });

  it("le bonus de la place ne se montre que s'il change, au dixième près (conseil 66)", () => {
    const [, small] = starGains("fr", growing({}), "heros-limule", grown(1));
    const texts = small?.parts.slice(-2).map((part) => part.text);
    expect(new Set(texts).size).toBe(2);
    expect(texts?.every((text) => /^\+\d+,\d\s%$/.test(text ?? ""))).toBe(true);
    const capped = growing({ owned: { "heros-megalodon": grown(30, 4) }, offense: null });
    expect(starGains("fr", capped, "heros-megalodon", grown(30, 4))).toHaveLength(1);
  });

  it("le gain d'une étoile est celui que l'équipe montrera, recherches et plafond compris", () => {
    const hero = "heros-mosasaure";
    const base = growing({ owned: { [hero]: grown(10) }, offense: hero });
    const state = { ...base, evolutions: { ...base.evolutions, ferocity: 10 } };
    const seen = (stars: number): string | undefined => {
      const heroes = { ...state.heroes, owned: { [hero]: grown(10, stars) } };
      return placeBonusFact("fr", { ...state, heroes }, "offense")?.parts.at(-1)?.text;
    };
    const [, bonus] = starGains("fr", state, hero, grown(10));
    const shown = bonus?.parts.slice(-2).map((part) => part.text);
    expect(shown).toEqual([seen(0), seen(1)]);
    expect(shown?.map((text) => text?.replace(/\D/g, ""))).toEqual(["87", "113"]);
    const big = "heros-megalodon";
    const full = growing({ owned: { [big]: grown(30, 4) }, offense: big });
    expect(starGains("fr", full, big, grown(30, 4))).toHaveLength(1);
  });

  it("un héros placé annonce le gain de sa place, jamais celui de l'autre", () => {
    const team = (offense: HeroId, defense: HeroId, level: number, stars: number, rank: number) => {
      const owned = { [offense]: grown(level, 3), [defense]: grown(level, stars) };
      const base = growing({ owned, offense, defense });
      return { ...base, evolutions: { ...base.evolutions, current: rank } };
    };
    const texts = (fact: Fact | null | undefined): (string | undefined)[] =>
      fact?.parts.slice(-2).map((part) => part.text) ?? [];
    const card = (...args: Parameters<typeof team>): string | undefined =>
      texts(placeBonusFact("fr", team(...args), "defense")).at(-1);
    const cases = [
      { offense: "heros-basilosaurus", hero: "heros-ichtyosaure", level: 20, stars: 3, rank: 20 },
      { offense: "heros-basilosaurus", hero: "heros-ichtyosaure", level: 10, stars: 1, rank: 0 },
      { offense: "heros-mosasaure", hero: "heros-coelacanthe", level: 20, stars: 1, rank: 0 },
    ] as const;
    const seen = cases.map(({ offense, hero, level, stars, rank }) => {
      const now = card(offense, hero, level, stars, rank);
      const later = card(offense, hero, level, stars + 1, rank);
      const state = team(offense, hero, level, stars, rank);
      const gains = starGains("fr", state, hero, grown(level, stars)).slice(1);
      expect(gains.map(texts), hero).toEqual(now === later ? [] : [[now, later]]);
      return now === later;
    });
    expect(seen).toEqual([true, false, false]);
  });
});

describe("ce que coûte une étoile (ADR 0173)", () => {
  const hero = "heros-limule";
  const cost = starUpCost(hero, grown(1));
  if (cost === null) throw new Error("une étoile attendue");

  it("ce qu'on a sur ce qu'il faut, en essences puis en ambre", () => {
    const { heroes } = rich(hero, grown(1), 3, 6);
    const gauges = starGauges("fr", heroes, hero, cost);
    expect(gauges.map(({ now, max }) => [now, max])).toEqual([
      [3, cost.cells],
      [6, cost.amber],
    ]);
  });

  it("une seule essence qui manque se dit au bon nombre", () => {
    const { heroes } = rich(hero, grown(1), cost.cells - 1, cost.amber);
    expect(starMissing("fr", heroes, hero, cost)[0]?.label).toBe("Essences pour Limule\u00a0: 1");
    expect(starMissing("en", heroes, hero, cost)[0]?.label).toBe("Essences for Horseshoe crab: 1");
  });

  it("ce qui manque se dit en bon français pour les quatorze héros", () => {
    for (const id of HERO_IDS) {
      const label = starMissing("fr", growing({}).heroes, id, cost)[0]?.label;
      expect(label).toContain("Essences pour");
      expect(label).not.toMatch(/\bde [AEIOUYHÉ]/);
    }
  });

  it("ce qui manque ne nomme que ce qui manque", () => {
    const missing = (cells: number, amber: number): (string | undefined)[] =>
      starMissing("fr", rich(hero, grown(1), cells, amber).heroes, hero, cost).map(
        (fact) => fact.parts[0]?.text,
      );
    expect(missing(cost.cells - 2, cost.amber)).toEqual(["2"]);
    expect(missing(cost.cells, cost.amber - 5)).toEqual(["5"]);
    expect(missing(cost.cells - 2, cost.amber - 5)).toEqual(["2", "5"]);
    expect(missing(cost.cells, cost.amber)).toEqual([]);
  });
});
