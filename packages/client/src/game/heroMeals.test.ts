import { devourPreview } from "@o27/core/hero-page";
import { HEROES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { growing, grown } from "../ui/heroGrowth.fixture";
import { mealIsOff, mealRows, mealWarning, mealsFor, tableOf } from "./heroMeals";
import { LEADER, hunt, sent, troopPlayer } from "./sorties.fixture";

const EATER = "heros-mosasaure";
const SMALL = "heros-ammonite";
const BIG = "heros-helicoprion";

describe("qui un héros peut dévorer (ADR 0173)", () => {
  it("les héros moins rares seulement, le meilleur repas d'abord", () => {
    const owned = {
      [EATER]: grown(4),
      [SMALL]: grown(6),
      [BIG]: grown(12),
      "heros-liopleurodon": grown(20),
    } as const;
    const meals = mealsFor("fr", growing({ owned }), EATER);
    expect(meals.map(({ hero, levels }) => [hero, levels])).toEqual([
      [BIG, 4],
      [SMALL, 2],
    ]);
  });

  it("un héros trop jeune reste dans la liste, avec le niveau qu'il lui faut", () => {
    const owned = { [EATER]: grown(4), [SMALL]: grown(HEROES.devourLevelDivisor - 1) };
    const [meal] = mealsFor("fr", growing({ owned }), EATER);
    expect(meal?.refusal?.label).toContain(String(HEROES.devourLevelDivisor));
  });

  it("un héros en route se refuse et dit quand il rentre", () => {
    const out = sent(troopPlayer(), hunt(0));
    const owned = { ...out.heroes.owned, [LEADER]: grown(9), [EATER]: grown(4) };
    const state = { ...out, heroes: { ...out.heroes, owned } };
    expect(mealsFor("fr", state, EATER)[0]?.refusal?.parts[0]?.icon).toEqual({
      kind: "line",
      name: "homeward",
    });
    expect(tableOf("fr", state, LEADER)).toBe("none");
  });
});

describe("la ligne « Dévorer » de la fiche (F-03)", () => {
  const table = (hero: typeof EATER | typeof SMALL, level: number, prey: boolean) =>
    tableOf(
      "fr",
      growing({
        owned: { [hero]: grown(level), ...(prey ? { "heros-tiktaalik": grown(9) } : {}) },
      }),
      hero,
    );

  it("s'ouvre s'il y a un héros moins rare, sinon dit qu'il n'y en a pas", () => {
    expect(table(EATER, 4, true)).toBe("open");
    expect(typeof table(EATER, 4, false)).toBe("object");
  });

  it("n'existe pas pour un héros commun, ni au niveau le plus haut", () => {
    expect(table(SMALL, 4, true)).toBe("none");
    expect(table(EATER, HEROES.maxLevel, true)).toBe("none");
  });
});

describe("un aperçu dont le repas devient impossible revient au choix (F-03, F-05)", () => {
  const owned = { [EATER]: grown(4), [SMALL]: grown(7) };
  const fine = growing({ owned });
  const out = sent(troopPlayer(), hunt(0));
  const away = { ...out.heroes.owned, [LEADER]: grown(9), [EATER]: grown(4) };
  const cases = {
    "le dévoré est au niveau 1": growing({ owned: { ...owned, [SMALL]: grown(1) } }),
    "l'un des deux est en route": { ...out, heroes: { ...out.heroes, owned: away } },
    "le dévoreur est au plus haut": growing({
      owned: { ...owned, [EATER]: grown(HEROES.maxLevel) },
    }),
  } as const;

  it.each(Object.entries(cases))("%s", (_, state) => {
    expect(mealIsOff(fine, EATER, SMALL)).toBe(false);
    const eaten = state.heroes.owned[SMALL] === undefined ? LEADER : SMALL;
    expect(mealIsOff(state, EATER, eaten)).toBe(true);
    const [meal] = mealsFor("fr", state, EATER);
    expect(meal?.refusal?.label.length).toBeGreaterThan(0);
  });
});

describe("l'aperçu d'un repas montre les deux héros (F-13)", () => {
  const state = (stars: number) =>
    growing({ owned: { [EATER]: grown(4), [SMALL]: grown(7, stars) } });

  it("niveau, étoiles et force, avant et après, lus dans le moteur", () => {
    const meal = devourPreview(state(2), EATER, SMALL);
    const rows = mealRows("fr", state(2), EATER, SMALL) ?? [];
    const numbers = rows.map(({ id, eaten, eater }) => [
      id,
      ...eaten.parts.map((part) => part.text),
      ...eater.parts.map((part) => part.text),
    ]);
    expect(numbers).toEqual([
      ["level", "7", "1", "4", "6"],
      ["star", "2", "1", "0"],
      [
        "force",
        ...[meal?.eaten.before, meal?.eaten.after, meal?.eater.before, meal?.eater.after].map(
          (side) => String(side?.power),
        ),
      ],
    ]);
  });

  it("la ligne du niveau dit « Niveau », sans le chevron d'une montée (G-04)", () => {
    const [first] = mealRows("fr", state(2), EATER, SMALL) ?? [];
    expect(first?.head.parts).toEqual([{ name: "Niveau" }]);
  });

  it("ne parle d'étoile perdue que si le dévoré en a une", () => {
    expect(mealWarning("fr", state(1), EATER, SMALL)).toContain("perd une étoile");
    expect(mealWarning("fr", state(0), EATER, SMALL)).not.toContain("étoile");
    expect((mealRows("fr", state(0), EATER, SMALL) ?? []).map((row) => row.id)).toEqual([
      "level",
      "force",
    ]);
  });

  it("un repas refusé n'a pas d'aperçu", () => {
    expect(mealRows("fr", state(1), SMALL, EATER)).toBeNull();
  });
});
