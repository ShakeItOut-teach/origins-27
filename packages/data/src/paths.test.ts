import { describe, expect, it } from "vitest";
import {
  BALANCE,
  PATH_FORKS,
  PATH_IDS,
  PATHS,
  PathsSchema,
  STRONG_AGAINST,
  UNLOCKS,
  UNOPENED_ORDERS,
  en,
  enScience,
  fr,
  frScience,
} from "./index";

describe("les 27 chemins : les fourches du souffle, de la perception et du corps", () => {
  it("les chiffres de la spécification passent le schéma, et BALANCE les reprend", () => {
    expect(PathsSchema.safeParse(PATHS).success).toBe(true);
    expect(BALANCE.paths).toEqual(PATHS);
  });

  it("chaque fourche a un cercle de ses trois branches, chaque branche une troupe à elle", () => {
    for (const fork of PATH_FORKS) {
      const mine = PATH_IDS.filter((id) => BALANCE.paths.branches[id].fork === fork);
      expect([...BALANCE.paths.forks[fork].cycle].sort()).toEqual([...mine].sort());
    }
    const troops = PATH_IDS.map((id) => BALANCE.paths.branches[id].troop);
    expect(new Set(troops).size).toBe(PATH_IDS.length);
  });

  it("refuse un cercle incomplet ou une troupe partagée", () => {
    const cycle = ["photosynthesis", "photosynthesis", "chemosynthesis"] as const;
    const broken = { ...PATHS, forks: { ...PATHS.forks, breath: { tier: 7, cycle } } };
    expect(PathsSchema.safeParse(broken).success).toBe(false);
    const shared = {
      ...PATHS,
      branches: {
        ...PATHS.branches,
        fermentation: { ...PATHS.branches.fermentation, troop: "diatom" },
      },
    };
    expect(PathsSchema.safeParse(shared).success).toBe(false);
    const soft = { ...PATHS, counter: { strongPercent: 200, weakPercent: 100 } };
    expect(PathsSchema.safeParse(soft).success).toBe(false);
  });

  it("les fourches se suivent : la perception s’ouvre après le souffle, jamais au même palier", () => {
    expect(BALANCE.paths.forks.breath.tier).toBeLessThan(BALANCE.paths.forks.sense.tier);
    for (const tier of [BALANCE.paths.forks.breath.tier, 1]) {
      const early = { ...PATHS, forks: { ...PATHS.forks, sense: { ...PATHS.forks.sense, tier } } };
      expect(PathsSchema.safeParse(early).success).toBe(false);
    }
    // Le corps après la perception, jamais au même palier.
    expect(BALANCE.paths.forks.sense.tier).toBeLessThan(BALANCE.paths.forks.body.tier);
    const body = { ...PATHS.forks.body, tier: BALANCE.paths.forks.sense.tier };
    expect(PathsSchema.safeParse({ ...PATHS, forks: { ...PATHS.forks, body } }).success).toBe(
      false,
    );
  });

  it("le corps : les chiffres de la spécification (parties 4 à 6)", () => {
    const { shell, colony, greatPredator } = BALANCE.paths.branches;
    // Jour 17 : le palier 11. La Coque arrête le Grand prédateur, qui dévore la Colonie, qui
    // submerge la Coque.
    expect(BALANCE.paths.forks.body).toEqual({
      tier: 11,
      cycle: ["shell", "greatPredator", "colony"],
    });
    expect(shell.effects).toEqual([{ stat: "defense", percent: 15, perZonePercent: 0 }]);
    // La Colonie : −10 % dans la spécification, −2 % depuis RJ-09 (ADR 0079, journal).
    expect(colony.effects).toEqual([{ stat: "upkeep", percent: -2, perZonePercent: 0 }]);
    expect(greatPredator.effects).toEqual([{ stat: "attack", percent: 15, perZonePercent: 0 }]);
    expect([shell.troop, colony.troop, greatPredator.troop]).toEqual([
      "coccolithophore",
      "volvox",
      "ctenophore",
    ]);
    const stats = (troop: "coccolithophore" | "volvox" | "ctenophore") => {
      const { power, defense, carry, upkeep, cost, proteins, seconds } = BALANCE.troops[troop];
      return [power, defense, carry, upkeep, cost.sugar, cost.bricks, proteins, seconds];
    };
    expect(stats("coccolithophore")).toEqual([6, 24, 4, 5, 380, 380, 30, 300]);
    expect(stats("volvox")).toEqual([14, 14, 6, 5, 450, 300, 25, 240]);
    expect(stats("ctenophore")).toEqual([22, 6, 4, 5, 540, 220, 30, 300]);
    // Le rang 4 : le même entretien que les troupes à gènes de ce rang.
    expect(BALANCE.troops.chaetognath.upkeep).toBe(5);
  });

  it("le Grand prédateur, et lui seul, grandit le butin de ses attaques gagnées (ADR 0079)", () => {
    for (const id of PATH_IDS) {
      const won = BALANCE.paths.branches[id].wonLootPercent;
      expect(won).toBe(id === "greatPredator" ? 25 : 0);
    }
    // Pas de malus de branche (ADR 0069, décision 7) : jamais un butin plus petit.
    const shrunk = {
      ...PATHS,
      branches: {
        ...PATHS.branches,
        greatPredator: { ...PATHS.branches.greatPredator, wonLootPercent: -10 },
      },
    };
    expect(PathsSchema.safeParse(shrunk).success).toBe(false);
    const broken = {
      ...PATHS,
      branches: {
        ...PATHS.branches,
        greatPredator: { ...PATHS.branches.greatPredator, wonLootPercent: 12.5 },
      },
    };
    expect(PathsSchema.safeParse(broken).success).toBe(false);
  });

  it("une branche a un seul bonus par statistique", () => {
    const effect = { stat: "carry", percent: 25, perZonePercent: 0 } as const;
    const twice = {
      ...PATHS,
      branches: {
        ...PATHS.branches,
        pseudopods: { ...PATHS.branches.pseudopods, effects: [effect, effect] },
      },
    };
    expect(PathsSchema.safeParse(twice).success).toBe(false);
  });

  it("la perception : les chiffres de la spécification (partie 4)", () => {
    const { magnetosomes, ocellus, pseudopods } = BALANCE.paths.branches;
    expect(BALANCE.paths.forks.sense).toEqual({
      tier: 9,
      cycle: ["ocellus", "magnetosomes", "pseudopods"],
    });
    expect(magnetosomes.effects).toEqual([{ stat: "travelTime", percent: -20, perZonePercent: 0 }]);
    expect(ocellus.effects).toEqual([{ stat: "defense", percent: 15, perZonePercent: 0 }]);
    expect(ocellus.spyLevels).toBe(2);
    // L’Œil voit venir les attaques plus tôt que tout le monde.
    expect(ocellus.warningMinutes).toBe(30);
    expect(ocellus.warningMinutes).toBeGreaterThan(BALANCE.rivals.incoming.warningMinutes);
    expect(pseudopods.effects.map((effect) => [effect.stat, effect.percent])).toEqual([
      ["carry", 25],
      ["huntProteins", 15],
    ]);
    // Seul l’Œil espionne mieux et voit venir plus tôt ; seule la Fermentation tient sans air.
    for (const id of PATH_IDS) {
      const branch = BALANCE.paths.branches[id];
      expect(branch.spyLevels > 0).toBe(id === "ocellus");
      expect(branch.warningMinutes !== null).toBe(id === "ocellus");
      expect(branch.anoxiaProof).toBe(id === "fermentation");
    }
  });

  // La puissance (et le classement) compte une cellule fille pour son attaque plus sa défense
  // (`troopPower`, core). Une troupe de branche qui y pèse plus que ses sœurs donne une avance
  // sans risque à sa branche : l'Œil avait 11 à 18 points d'avance en milieu de saison avec une
  // Guetteuse à 4 + 11 contre 8 + 2 et 6 + 4 (RJ-07, RJ-09, ADR 0079).
  it("dans une fourche, les troupes de branche pèsent autant dans la puissance, à 2 points près", () => {
    for (const fork of PATH_FORKS) {
      const weights = PATH_IDS.filter((id) => BALANCE.paths.branches[id].fork === fork).map(
        (id) => {
          const troop = BALANCE.troops[BALANCE.paths.branches[id].troop];
          return troop.power + troop.defense;
        },
      );
      expect(Math.max(...weights) - Math.min(...weights)).toBeLessThanOrEqual(2);
    }
  });

  it("une troupe de branche est du palier de sa fourche, sans gène ni famille", () => {
    for (const id of PATH_IDS) {
      const branch = BALANCE.paths.branches[id];
      const troop = BALANCE.troops[branch.troop];
      expect(troop.tier).toBe(BALANCE.paths.forks[branch.fork].tier);
      expect(troop.family).toBeNull();
      expect(troop.genes).toBe(0);
      // Elle compte double contre une sorte de proie, comme les troupes de son rang ; celles du
      // corps contre aucune : leur force, c'est le contre du corps (spécification, partie 5).
      expect(STRONG_AGAINST[branch.troop] === null).toBe(branch.fork === "body");
    }
  });

  it("aucune fourche ne s'ouvre avant son ordre : choosePath n'est dans aucun palier (B-23)", () => {
    expect(UNOPENED_ORDERS).toContain("choosePath");
    expect(UNLOCKS.some((unlock) => unlock.orders.includes("choosePath"))).toBe(false);
  });

  it("chaque branche et chaque troupe ont leurs textes, simples et savants, en deux langues", () => {
    for (const id of PATH_IDS) {
      const troop = BALANCE.paths.branches[id].troop;
      for (const texts of [fr, en] as readonly Readonly<Record<string, string>>[]) {
        expect(texts[`path.${id}.name`]).toBeTruthy();
        expect(texts[`path.${id}.effect`]).toContain("{percent}");
        expect(texts[`path.${id}.beats`]).toBeTruthy();
        expect(texts[`troop.${troop}.name`]).toBeTruthy();
        expect(texts[`troop.${troop}.role`]).toBeTruthy();
      }
      // Le nom savant d’une troupe existe toujours ; celui d’une branche, quand il diffère.
      for (const texts of [frScience, enScience] as readonly Readonly<Record<string, string>>[]) {
        expect(texts[`path.${id}.name`]).not.toBe("");
        expect(texts[`troop.${troop}.name`]).toBeTruthy();
      }
    }
    expect(fr["fork.breath.name"]).toBe("Respirer");
    expect(fr["fork.sense.name"]).toBe("Percevoir");
    // Les noms validés par le propriétaire (ADR 0069), en deux jeux : le nom savant (science.ts)
    // et le mot simple. Le joueur choisit lequel il lit, dans ses réglages.
    expect(frScience["path.ocellus.name"]).toBe("Ocelle");
    expect(fr["path.ocellus.name"]).toBe("Œil");
    expect(fr["fork.body.name"]).toBe("Le corps");
    // Au corps, la spécification ne donne qu’un nom par branche : `science.ts` n’en a pas
    // d’autre, et le joueur lit le même dans les deux jeux.
    const science: Readonly<Record<string, string>> = frScience;
    for (const [id, name] of [
      ["shell", "Coque"],
      ["colony", "Colonie"],
      ["greatPredator", "Grand prédateur"],
    ] as const) {
      expect(fr[`path.${id}.name`]).toBe(name);
      expect(science[`path.${id}.name`]).toBeUndefined();
    }
    // Les troupes du corps : le nom de la spécification, simple à l’écran, savant à part.
    expect(fr["troop.coccolithophore.name"]).toBe("Cuirassée de craie");
    expect(frScience["troop.coccolithophore.name"]).toBe("Coccolithophore");
    expect(fr["troop.volvox.name"]).toBe("Sphère");
    expect(fr["troop.ctenophore.name"]).toBe("Peigne");
    expect(frScience["troop.ctenophore.name"]).toBe("Cténophore");
  });

  it("chaque texte d’effet reçoit les nombres de sa branche, et rien d’autre", () => {
    for (const id of PATH_IDS) {
      const branch = BALANCE.paths.branches[id];
      for (const texts of [fr, en] as readonly Readonly<Record<string, string>>[]) {
        const text = texts[`path.${id}.effect`] ?? "";
        expect(text.includes("{spyLevels}")).toBe(branch.spyLevels > 0);
        expect(text.includes("{warningMinutes}")).toBe(branch.warningMinutes !== null);
        expect(text.includes("{other}")).toBe(branch.effects.length > 1);
        expect(text.includes("{wonLoot}")).toBe(branch.wonLootPercent > 0);
      }
    }
  });
});
