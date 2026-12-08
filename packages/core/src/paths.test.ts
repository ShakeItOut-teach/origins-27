/**
 * Les 27 chemins, fourche du souffle (RJ-04) : le choix sans retour, ses effets, le contre entre
 * branches, et les branches des organismes simulés.
 */
import {
  BALANCE,
  en,
  fr,
  PATH_IDS,
  PREY_KINDS,
  STRONG_AGAINST,
  TROOP_IDS,
  UNOPENED_ORDERS,
} from "@o27/data";
import type { Order, PathId, TroopId } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  anoxiaProof,
  applyOrder,
  counterPercent,
  createPlayer,
  crisisKind,
  crisisOf,
  DAY_MS,
  forkBranches,
  forkDay,
  huntForce,
  MICRO,
  modifierPercent,
  NO_PATHS,
  organismPaths,
  partyOf,
  partyPower,
  playerAnoxia,
  PATH_TROOPS,
  pathEffectWords,
  pathPercent,
  productionRate,
  raidForce,
  troopAttack,
  troopDefense,
  troopShown,
  versusPower,
  visibleRivals,
} from "./index";
import { organismDraw } from "./rival-draws";
import type { FoePaths, OrderErrorCode, PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
/** Le sixième jour : la fourche du souffle (jour 4) est passée. */
const NOW = SEASON + 5 * DAY_MS + 3_600_000;
const PREVIEW = { preview: true } as const;
/** Les trois branches du souffle. */
const BREATH = forkBranches("breath");

/** Un joueur au palier de la fourche, riche, Pouponnière construite. */
function atFork(tier: number = BALANCE.paths.forks.breath.tier): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier,
    organelles: { ...base.organelles, mitochondrion: 2, vacuole: 6, nursery: 3 },
    resources: { sugar: 5_000 * MICRO, bricks: 5_000 * MICRO, proteins: 500 * MICRO },
  };
}

function run(state: PlayerState, order: Order, context = PREVIEW): PlayerState {
  const result = applyOrder(state, order, state.now, context);
  if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
  return result.state;
}

function refusal(state: PlayerState, order: Order, context = PREVIEW): OrderErrorCode | null {
  const result = applyOrder(state, order, state.now, context);
  return result.ok ? null : result.error;
}

function choose(path: PathId): Order {
  return { type: "choosePath", path };
}

function troopOf(path: PathId): TroopId {
  return BALANCE.paths.branches[path].troop;
}

describe("choisir sa branche (fourche du souffle)", () => {
  it("la fourche n'est pas ouverte : sans aperçu, le choix est refusé à tous (B-23, ADR 0077)", () => {
    expect(UNOPENED_ORDERS).toContain("choosePath");
    for (const tier of [0, 7, 9, 13]) {
      for (const path of PATH_IDS) {
        expect(refusal(atFork(tier), choose(path), {} as typeof PREVIEW)).toBe("locked");
      }
    }
  });

  it("l'aperçu des robots n'ouvre la fourche qu'à son palier", () => {
    expect(refusal(atFork(0), choose("fermentation"))).toBe("locked");
    const chosen = run(atFork(), choose("fermentation"));
    expect(chosen.paths.breath).toEqual({ path: "fermentation", at: NOW });
  });

  it("l'aperçu n'ouvre aucun autre ordre fermé", () => {
    const early = atFork(0);
    expect(refusal(early, { type: "trainTroop", troop: "hunter", count: 1 })).toBe("locked");
  });

  it("le choix est sans retour : un second choix est refusé, même le même", () => {
    const chosen = run(atFork(), choose("photosynthesis"));
    for (const path of BREATH) expect(refusal(chosen, choose(path))).toBe("alreadyChosen");
  });

  it("le choix est raconté par un événement", () => {
    const result = applyOrder(atFork(), choose("chemosynthesis"), NOW, PREVIEW);
    if (!result.ok) throw new Error("ordre refusé");
    expect(result.events).toContainEqual({
      type: "pathChosen",
      at: NOW,
      fork: "breath",
      path: "chemosynthesis",
    });
  });

  it("une branche fermée n'a aucun ordre possible : ses cellules ne naissent pas", () => {
    for (const path of BREATH) {
      const before = atFork();
      // Avant le choix, aucune troupe de branche.
      for (const troop of PATH_TROOPS) {
        expect(refusal(before, { type: "trainTroop", troop, count: 1 })).toBe("locked");
        expect(troopShown(before, troop)).toBe(false);
      }
      const chosen = run(before, choose(path));
      const mine = troopOf(path);
      expect(troopShown(chosen, mine)).toBe(true);
      expect(run(chosen, { type: "trainTroop", troop: mine, count: 2 }).training).not.toBeNull();
      for (const other of BREATH.map(troopOf).filter((troop) => troop !== mine)) {
        expect(refusal(chosen, { type: "trainTroop", troop: other, count: 1 })).toBe("pathClosed");
        expect(troopShown(chosen, other)).toBe(false);
      }
    }
  });
});

describe("ce que change chaque branche", () => {
  const branches = BALANCE.paths.branches;

  it("Photosynthèse et Chimiosynthèse changent avec la zone, la Fermentation non", () => {
    for (const zone of BALANCE.ocean.zones.map((_, index) => index)) {
      for (const path of BREATH) {
        const state = run({ ...atFork(), zone }, choose(path));
        const [effect] = branches[path].effects;
        if (effect === undefined) throw new Error("un effet attendu");
        expect(pathPercent(state, effect.stat)).toBe(effect.percent + effect.perZonePercent * zone);
        const before = modifierPercent({ ...atFork(), zone }, effect.stat);
        expect(modifierPercent(state, effect.stat)).toBe(
          Math.max(BALANCE.modifierFloorPercent, before + pathPercent(state, effect.stat)),
        );
      }
    }
    expect(branches.photosynthesis.effects[0]?.perZonePercent).toBeGreaterThan(0);
    expect(branches.chemosynthesis.effects[0]?.perZonePercent).toBeLessThan(0);
    expect(branches.fermentation.effects[0]?.perZonePercent).toBe(0);
  });

  it("le texte d'une branche reçoit des nombres positifs : « 5 % de moins », jamais « -5 % de moins »", () => {
    expect(pathEffectWords("chemosynthesis")).toEqual({
      percent: 18,
      perZone: 5,
      other: 0,
      spyLevels: 0,
      warningMinutes: 0,
      wonLoot: 0,
    });
    // Les trajets plus courts : « 20 % plus courts », jamais « -20 % ».
    expect(pathEffectWords("magnetosomes").percent).toBe(20);
    expect(pathEffectWords("pseudopods")).toMatchObject({ percent: 25, other: 15 });
    expect(pathEffectWords("ocellus")).toMatchObject({
      percent: 15,
      spyLevels: 2,
      warningMinutes: 30,
    });
    for (const path of PATH_IDS) {
      const words = pathEffectWords(path);
      expect(words.perZone).toBe(
        Math.abs(BALANCE.paths.branches[path].effects[0]?.perZonePercent ?? 0),
      );
      for (const texts of [fr, en]) {
        let filled: string = texts[`path.${path}.effect`];
        for (const [key, value] of Object.entries(words)) {
          filled = filled.replace(`{${key}}`, String(value));
        }
        expect(filled).not.toMatch(/[-−]\s?\d/);
        expect(filled).not.toContain("{");
      }
    }
    expect(fr["path.chemosynthesis.effect"]).toContain("{perZone} % de moins");
  });

  it("sans branche, rien ne change", () => {
    const state = atFork();
    for (const stat of ["sugarProduction", "attack", "defense"] as const) {
      expect(pathPercent(state, stat)).toBe(0);
    }
    expect(anoxiaProof(state)).toBe(false);
  });

  it("seule la Fermentation ne perd rien sans air", () => {
    for (const path of BREATH) {
      expect(anoxiaProof(run(atFork(), choose(path)))).toBe(path === "fermentation");
    }
  });

  it("dans une zone anoxique, la Fermentation produit à plein, les autres au ralenti", () => {
    const anoxic = findAnoxia();
    const free = productionRate(anoxic, "sugar");
    const malus = BALANCE.events.anoxia.productionPercent;
    expect(malus).toBeLessThan(0);
    for (const path of BREATH) {
      const state = {
        ...anoxic,
        paths: { breath: { path, at: anoxic.now }, sense: null, body: null },
      };
      const percent = 100 + pathPercent(state, "sugarProduction");
      const rate = productionRate(state, "sugar");
      if (path === "fermentation") {
        // Sans le malus : plus que sans branche, et plus que ce que l'air lui aurait retiré.
        expect(rate).toBeGreaterThan(free);
        expect(rate).toBeGreaterThan(Math.floor((free * percent) / 100));
      } else {
        // Le malus s'applique comme à tous : jamais plus que la branche sans air ne compte.
        expect(rate).toBeLessThanOrEqual(Math.ceil((free * percent) / 100));
      }
    }
  });
});

/** Une place et un instant de la saison où la cellule est prise dans une zone anoxique. */
function findAnoxia(): PlayerState {
  for (let slot = 0; slot < 500; slot += 1) {
    const base = { ...atFork(BALANCE.events.tier), slot };
    for (let hour = 0; hour < 27 * 24; hour += 1) {
      const state = { ...base, now: SEASON + hour * 3_600_000 };
      if (playerAnoxia(state) !== null) return state;
    }
  }
  throw new Error("aucune zone anoxique dans ce monde");
}

describe("le contre entre branches : ×2 ou ×½, sans tirage", () => {
  /** Un adversaire qui a pris cette branche, et rien à l'autre fourche. */
  const foe = (path: PathId): FoePaths => ({
    ...NO_PATHS,
    [BALANCE.paths.branches[path].fork]: path,
  });

  it("chaque branche bat la suivante du cercle et perd contre la précédente", () => {
    // Photosynthèse → Fermentation → Chimiosynthèse → Photosynthèse.
    expect(counterPercent("diatom", foe("fermentation"))).toBe(200);
    expect(counterPercent("diatom", foe("chemosynthesis"))).toBe(50);
    expect(counterPercent("metopus", foe("chemosynthesis"))).toBe(200);
    expect(counterPercent("metopus", foe("photosynthesis"))).toBe(50);
    expect(counterPercent("beggiatoa", foe("photosynthesis"))).toBe(200);
    expect(counterPercent("beggiatoa", foe("fermentation"))).toBe(50);
    // L'Œil → la Boussole → l'Englobeuse → l'Œil.
    expect(counterPercent("erythropsidinium", foe("magnetosomes"))).toBe(200);
    expect(counterPercent("erythropsidinium", foe("pseudopods"))).toBe(50);
    expect(counterPercent("nauplius", foe("pseudopods"))).toBe(200);
    expect(counterPercent("nauplius", foe("ocellus"))).toBe(50);
    expect(counterPercent("foraminifer", foe("ocellus"))).toBe(200);
    expect(counterPercent("foraminifer", foe("magnetosomes"))).toBe(50);
    // La Coque → le Grand prédateur → la Colonie → la Coque.
    expect(counterPercent("coccolithophore", foe("greatPredator"))).toBe(200);
    expect(counterPercent("coccolithophore", foe("colony"))).toBe(50);
    expect(counterPercent("ctenophore", foe("colony"))).toBe(200);
    expect(counterPercent("ctenophore", foe("shell"))).toBe(50);
    expect(counterPercent("volvox", foe("shell"))).toBe(200);
    expect(counterPercent("volvox", foe("greatPredator"))).toBe(50);
    for (const path of PATH_IDS) expect(counterPercent(troopOf(path), foe(path))).toBe(100);
  });

  it("chaque troupe de branche porte le contre de SA fourche, jamais celui d'une autre", () => {
    // Un adversaire qui a choisi aux trois fourches : chaque troupe ne regarde que la sienne.
    const both: FoePaths = { breath: "fermentation", sense: "pseudopods", body: "colony" };
    expect(counterPercent("diatom", both)).toBe(200);
    expect(counterPercent("nauplius", both)).toBe(200);
    expect(counterPercent("metopus", both)).toBe(100);
    expect(counterPercent("erythropsidinium", both)).toBe(50);
    expect(counterPercent("ctenophore", both)).toBe(200);
    expect(counterPercent("volvox", both)).toBe(100);
    expect(counterPercent("coccolithophore", both)).toBe(50);
    // Un adversaire qui n'a choisi qu'au souffle : la perception compte ×1, la sorte de proie reste.
    for (const path of forkBranches("sense")) {
      expect(counterPercent(troopOf(path), foe("fermentation"))).toBeNull();
    }
    for (const path of BREATH) expect(counterPercent(troopOf(path), foe("ocellus"))).toBeNull();
    // Un adversaire sans corps : les troupes du corps comptent ×1 (et n'ont pas de sorte de proie).
    const early: FoePaths = { breath: "fermentation", sense: "ocellus", body: null };
    for (const path of forkBranches("body"))
      expect(counterPercent(troopOf(path), early)).toBeNull();
  });

  it("une cellule à gènes, ou un adversaire sans branche : pas de contre", () => {
    for (const troop of TROOP_IDS.filter((id) => !PATH_TROOPS.includes(id))) {
      for (const path of PATH_IDS) expect(counterPercent(troop, foe(path))).toBeNull();
    }
    for (const troop of PATH_TROOPS) expect(counterPercent(troop, NO_PATHS)).toBeNull();
  });

  it("les valeurs restent entières : ×½ est arrondi au-dessus, jamais 0", () => {
    expect(troopAttack("diatom", "soft", foe("fermentation"))).toBe(2);
    expect(troopAttack("diatom", "soft", foe("chemosynthesis"))).toBe(1);
    expect(troopAttack("metopus", "soft", foe("photosynthesis"))).toBe(2);
    // La Verrière défend 5 : sa moitié, 2,5, compte 3.
    expect(troopDefense("diatom", foe("chemosynthesis"))).toBe(3);
    expect(troopDefense("beggiatoa", foe("photosynthesis"))).toBe(4);
    for (const troop of PATH_TROOPS) {
      for (const path of PATH_IDS) {
        expect(Number.isSafeInteger(troopAttack(troop, "soft", foe(path)))).toBe(true);
        expect(troopAttack(troop, "soft", foe(path))).toBeGreaterThan(0);
        expect(troopDefense(troop, foe(path))).toBeGreaterThan(0);
      }
    }
  });

  it("jamais cumulé avec la sorte de proie", () => {
    for (const troop of PATH_TROOPS) {
      const power = BALANCE.troops[troop].power;
      // Les troupes du corps n'ont pas de sorte de proie : contre n'importe laquelle, ×1.
      for (const kind of STRONG_AGAINST[troop] === null ? PREY_KINDS : [STRONG_AGAINST[troop]]) {
        const preyPower =
          kind === STRONG_AGAINST[troop] ? power * BALANCE.hunt.strongMultiplier : power;
        expect(troopAttack(troop, kind)).toBe(preyPower);
        for (const path of PATH_IDS) {
          const counter = counterPercent(troop, foe(path));
          // Le contre à la place de la sorte de proie ; sans contre (l'autre fourche), la sorte.
          expect(troopAttack(troop, kind, foe(path))).toBe(
            counter === null ? preyPower : Math.ceil((power * counter) / 100),
          );
        }
      }
    }
    // Jamais ×4 ni ×¼ : au plus le double, au moins la moitié de sa force.
    for (const troop of TROOP_IDS) {
      for (const kind of PREY_KINDS) {
        for (const path of PATH_IDS) {
          const value = troopAttack(troop, kind, foe(path));
          expect(value).toBeLessThanOrEqual(BALANCE.troops[troop].power * 2);
          expect(value).toBeGreaterThanOrEqual(Math.ceil(BALANCE.troops[troop].power / 2));
        }
      }
    }
  });

  it("sans branche en face, la force est exactement celle de la chasse (signatures gardées)", () => {
    const counts = fc.record(
      Object.fromEntries(TROOP_IDS.map((id) => [id, fc.nat({ max: 50 })])) as Record<
        TroopId,
        fc.Arbitrary<number>
      >,
    );
    const kinds = fc.constantFrom(...PREY_KINDS);
    fc.assert(
      fc.property(counts, kinds, fc.boolean(), (party, kind, struck) => {
        expect(versusPower(party, kind)).toBe(partyPower(party, kind));
        expect(versusPower(party, kind, NO_PATHS)).toBe(partyPower(party, kind));
        expect(raidForce(party, kind, struck)).toBe(raidForce(party, kind, struck, NO_PATHS));
      }),
      { numRuns: 200 },
    );
  });

  it("une proie n'a jamais de branche : la chasse ne connaît pas le contre", () => {
    const party = partyOf(Object.fromEntries(PATH_TROOPS.map((troop) => [troop, 10])));
    for (const kind of PREY_KINDS) {
      expect(huntForce(party, kind, false)).toBe(partyPower(party, kind));
      expect(huntForce(party, kind, false)).toBe(versusPower(party, kind, NO_PATHS));
    }
  });
});

describe("les branches des organismes simulés", () => {
  it("viennent de la graine du monde : la même place a toujours la même branche", () => {
    for (const seed of [1, 27, 4_242]) {
      for (let slot = 0; slot < 500; slot += 37) {
        expect(organismPaths(seed, slot, 10)).toEqual(organismPaths(seed, slot, 10));
      }
    }
  });

  it("ne se voient qu'à partir du jour de la fourche", () => {
    expect(forkDay("breath")).toBe(4);
    for (let slot = 0; slot < 50; slot += 1) {
      expect(organismPaths(27, slot, 3)).toEqual(NO_PATHS);
      expect(organismPaths(27, slot, 4).breath).not.toBeNull();
    }
  });

  it("à chaque fourche, les trois branches sont prises, à peu près autant", () => {
    for (const seed of [1, 27, 4_242]) {
      const counts = new Map<PathId, number>();
      for (let slot = 0; slot < 500; slot += 1) {
        const { breath, sense, body } = organismPaths(seed, slot, 17);
        for (const path of [breath, sense, body]) {
          if (path !== null) counts.set(path, (counts.get(path) ?? 0) + 1);
        }
      }
      for (const path of PATH_IDS) expect(counts.get(path) ?? 0).toBeGreaterThan(120);
    }
  });

  it("la perception ne se voit qu'à partir du jour 9", () => {
    expect(forkDay("sense")).toBe(9);
    for (let slot = 0; slot < 50; slot += 1) {
      expect(organismPaths(27, slot, 8).sense).toBeNull();
      expect(organismPaths(27, slot, 9).sense).not.toBeNull();
    }
  });

  it("la perception ne change pas le souffle déjà tiré : la même branche, place par place", () => {
    // L'empreinte des branches du souffle d'avant la perception, figée le 07/12/2026 (RJ-07).
    const digest = [1, 27, 4_242]
      .map((seed) =>
        Array.from({ length: 500 }, (_, slot) => String(organismPaths(seed, slot, 27).breath)).join(
          "|",
        ),
      )
      .join("#");
    expect(fnv(digest)).toBe(BREATH_DIGEST);
  });

  it("le corps ne change pas la perception déjà tirée : la même branche, place par place", () => {
    // L'empreinte des branches de la perception d'avant le corps, figée le 07/12/2026 (RJ-08).
    const digest = [1, 27, 4_242]
      .map((seed) =>
        Array.from({ length: 500 }, (_, slot) => String(organismPaths(seed, slot, 27).sense)).join(
          "|",
        ),
      )
      .join("#");
    expect(fnv(digest)).toBe(SENSE_DIGEST);
  });

  it("aucun autre tirage d'organisme ne bouge : noms, sortes, teintes, tempéraments, caractères", () => {
    // L'empreinte des tirages d'avant les 27 chemins, figée le 07/12/2026 sur trois graines.
    const digest = [1, 27, 4_242]
      .map((seed) =>
        Array.from({ length: 500 }, (_, slot) =>
          JSON.stringify([organismDraw(seed, slot), visibleRivals(seed, slot)]),
        ).join("|"),
      )
      .join("#");
    expect(fnv(digest)).toBe(DRAWS_DIGEST);
  });
});

/** Une empreinte courte et stable d'un long texte (FNV-1a sur 32 bits). */
function fnv(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193) >>> 0;
  }
  return hash;
}

const DRAWS_DIGEST = 3_452_433_780;
const BREATH_DIGEST = 2_043_559_635;
const SENSE_DIGEST = 4_129_544_744;

describe("la crise anoxique et la Fermentation", () => {
  /** Un joueur en tête du classement, le jour de la crise, dans un monde à cette crise. */
  function inCrisis(kind: "anoxia" | "glaciation", path: PathId | null): PlayerState {
    let worldSeed = 1;
    while (crisisKind(worldSeed) !== kind) worldSeed += 1;
    const at = SEASON + (BALANCE.crisis.day - 1) * DAY_MS + 3_600_000;
    const base = createPlayer(7, SEASON, at, { worldSeed, slot: 4 });
    return {
      ...base,
      tier: BALANCE.crisis.tier,
      // Une grande armée : le joueur est en tête du classement, là où la crise pèse le plus.
      troops: partyOf({ chaetognath: 5000 }),
      paths: {
        breath: path === null ? null : { path, at: SEASON + 4 * DAY_MS },
        sense: null,
        body: null,
      },
    };
  }

  it("la Fermentation ne perd rien à la crise anoxique ; les autres branches, si", () => {
    const free = crisisOf(inCrisis("anoxia", null))?.percent ?? 0;
    expect(free).toBeLessThan(0);
    for (const path of PATH_IDS) {
      const percent = crisisOf(inCrisis("anoxia", path))?.percent;
      expect(percent).toBe(path === "fermentation" ? 0 : free);
    }
  });

  it("contre une autre crise, la Fermentation ne protège de rien", () => {
    const free = crisisOf(inCrisis("glaciation", null))?.percent;
    expect(crisisOf(inCrisis("glaciation", "fermentation"))?.percent).toBe(free);
  });
});
