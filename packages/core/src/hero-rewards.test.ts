import { BALANCE, HEROES, RETIRED_ORGANELLES } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  advance,
  amberOf,
  applyOrder,
  apexNeeds,
  createPlayer,
  DAY_MS,
  deserializeState,
  MICRO,
  modifierPercent,
  productionRate,
  serializeState,
} from "./index";
import type { Battle, BattleSide, GameEvent, PlayerState, Quest } from "./index";
import { trackFights } from "./amber";
import { SAVE_V26 } from "./saves.fixture";

const T0 = 1_800_000_000_000;
const WORLD = { worldSeed: 27, slot: 4 };

/** Un joueur au palier 4 dont les tâches du jour sont celles qu'on veut. */
function withTasks(items: readonly Partial<Quest>[]): PlayerState {
  const base = createPlayer(7, T0, T0, WORLD);
  const quests = items.map((patch, index): Quest => ({
    id: index === 5 ? "challengeHunts" : "build",
    target: 1,
    progress: 1,
    challenge: index === 5,
    claimed: false,
    ...patch,
  }));
  return {
    ...base,
    tier: 4,
    counters: {
      ...base.counters,
      harvests: 10,
      organellesBuilt: 4,
      mutationsChosen: 1,
      mapHarvests: 5,
    },
    quests: { day: 1, items: quests },
    heroes: { ...base.heroes, chests: 0, arrival: 0 },
  };
}

function claim(state: PlayerState, index: number): PlayerState {
  const result = applyOrder(state, { type: "claimQuest", index }, T0 + 1000);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}

describe("les tâches du jour donnent des coffres de héros (ADR 0135)", () => {
  it("cinq tâches et un défi par jour", () => {
    const state = advance({ ...createPlayer(7, T0, T0, WORLD), tier: 4 }, T0 + 1).state;
    expect(state.quests?.items.map((quest) => quest.challenge)).toEqual([
      false,
      false,
      false,
      false,
      false,
      true,
    ]);
  });

  it("un coffre par tâche, un de plus à la cinquième ; un défi n'en donne pas", () => {
    let state = withTasks([{}, {}, {}, {}, {}, {}]);
    for (let index = 0; index < 4; index++) state = claim(state, index);
    expect(state.heroes.chests).toBe(4 * HEROES.daily.perQuest);
    expect(state.heroes.bonus).toBe(0);
    state = claim(state, 4);
    expect(state.heroes.chests).toBe(5 * HEROES.daily.perQuest + HEROES.daily.allDone);
    // Le coffre de plus est gardé à part : il tire ses rangs plus généreusement.
    expect(state.heroes.bonus).toBe(HEROES.daily.allDone);
    state = claim(state, 5);
    expect(state.heroes.chests).toBe(6);
  });

  it("à minuit, les tâches finies mais pas ouvertes donnent leurs coffres, et le sixième", () => {
    const state = withTasks([{ claimed: true }, { claimed: true }, {}, {}, {}, {}]);
    const next = advance(state, T0 + DAY_MS + 1000).state;
    expect(next.heroes.chests).toBe(3 + HEROES.daily.allDone);
    expect(next.heroes.bonus).toBe(HEROES.daily.allDone);
    const unfinished = withTasks([{}, {}, {}, {}, { progress: 0 }, {}]);
    expect(advance(unfinished, T0 + DAY_MS + 1000).state.heroes).toMatchObject({
      chests: 4,
      bonus: 0,
    });
  });
});

describe("dix coffres de héros à chaque niveau du Noyau (ADR 0139)", () => {
  function building(organelle: OrganelleId, toLevel: number): PlayerState {
    const base = createPlayer(7, T0, T0, WORLD);
    return {
      ...base,
      organelles: { ...base.organelles, [organelle]: toLevel - 1 },
      construction: { organelle, toLevel, endsAt: T0 + 1000, helped: false },
    };
  }

  it("chaque niveau du Noyau, au-delà du rang 20 aussi ; rien pour un autre organite", () => {
    for (const level of [2, 21]) {
      const step = advance(building("nucleus", level), T0 + 2000);
      expect(step.state.organelles.nucleus).toBe(level);
      expect(step.state.heroes.chests).toBe(HEROES.arrivalChests + HEROES.nucleusChests);
      expect(step.events).toContainEqual({
        type: "heroChestsEarned",
        at: T0 + 1000,
        count: HEROES.nucleusChests,
      });
    }
    const other = advance(building("vacuole", 2), T0 + 2000);
    expect(other.state.organelles.vacuole).toBe(2);
    expect(other.state.heroes.chests).toBe(HEROES.arrivalChests);
  });
});

describe("la ressource d'un coffre de tâche suit la production (ADR 0139)", () => {
  const FIXED = BALANCE.chests.normal;

  /** Le contenu du coffre de la première tâche, sur dix jours : chaque jour son tirage. */
  function loots(patch: Partial<PlayerState>) {
    return Array.from({ length: 10 }, (_, day) => {
      const base = withTasks([{}]);
      const state = {
        ...base,
        ...patch,
        quests: { day: day + 1, items: base.quests?.items ?? [] },
      };
      const result = applyOrder(state, { type: "claimQuest", index: 0 }, T0 + 1000);
      if (!result.ok) throw new Error(result.error);
      const opened = result.events.find((event) => event.type === "chestOpened");
      if (opened?.type !== "chestOpened") throw new Error("coffre attendu");
      return { state: result.state, loot: opened.loot };
    });
  }

  it("une cellule riche : au moins `productionHours` heures de sa production de sucre ou de briques", () => {
    const base = withTasks([{}]);
    const organelles = { ...base.organelles, mitochondrion: 20, ribosome: 20 };
    const rich = { ...base, organelles };
    const seen = new Set<string>();
    for (const { loot } of loots({ organelles })) {
      for (const resource of ["sugar", "bricks"] as const) {
        const amount = loot[resource];
        if (amount === undefined) continue;
        seen.add(resource);
        const produced =
          productionRate(rich, resource) * BALANCE.chests.productionHours * 3_600_000;
        expect(amount).toBe(Math.max(FIXED[resource], Math.floor(produced / MICRO)));
        expect(amount).toBeGreaterThan(FIXED[resource]);
      }
      if (loot.proteins !== undefined) expect(loot.proteins).toBe(FIXED.proteins);
      if (loot.energy !== undefined) expect(loot.energy).toBe(FIXED.energy);
    }
    expect([...seen].sort()).toEqual(["bricks", "sugar"]);
  });

  it("une cellule neuve : la quantité fixe", () => {
    for (const { loot } of loots({})) {
      for (const [resource, amount] of Object.entries(loot)) {
        expect(amount).toBe(FIXED[resource as keyof typeof FIXED]);
      }
    }
  });

  it("à minuit, un coffre de tâche mis de côté suit aussi la production", () => {
    const base = withTasks([{}]);
    const organelles = { ...base.organelles, mitochondrion: 20, ribosome: 20 };
    let seen = 0;
    for (let day = 1; day <= 10; day++) {
      const items = base.quests?.items ?? [];
      const state = { ...base, organelles, quests: { day, items } };
      const chest = advance(state, T0 + DAY_MS + 1000).state.chests.find(
        (entry) => entry.kind === "quest",
      );
      if (chest === undefined) throw new Error("coffre attendu");
      for (const resource of ["sugar", "bricks"] as const) {
        if (chest[resource] === 0) continue;
        seen++;
        expect(chest[resource]).toBeGreaterThan(FIXED[resource] * MICRO);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});

function side(lost: number): BattleSide {
  return {
    troops: [{ troop: "hunter", count: lost * 2, each: 1, strong: false, lost }],
    lines: [],
    total: lost,
    lossPercent: 50,
  };
}

function battle(attackerLost: number, defenderLost: number): Battle {
  return {
    mine: "attacker",
    attacker: side(attackerLost),
    defender: side(defenderLost),
    attackerWon: true,
    kind: null,
  };
}

describe("l'ambre se gagne au combat, plus contre un ennemi que contre une proie", () => {
  const rules = HEROES.amber;
  const hunt: GameEvent = {
    type: "huntReturned",
    at: T0,
    prey: "h:1:1",
    won: true,
    gained: 0,
    lost: 0,
    losses: 0,
    cancelled: false,
  };
  const raid: GameEvent = {
    type: "raidReturned",
    at: T0,
    rival: "o:3",
    won: true,
    gained: { sugar: 0, bricks: 0, proteins: 0 },
    lost: 0,
    losses: 0,
    boosts: 0,
    cancelled: false,
    battle: battle(1, 12),
  };

  it("une proie, une attaque gagnée, une attaque repoussée, les cellules tuées", () => {
    expect(amberOf(hunt)).toBe(rules.huntWon);
    expect(amberOf({ ...hunt, won: false })).toBe(0);
    expect(amberOf({ ...hunt, cancelled: true })).toBe(0);
    const simulated = rules.simulated;
    expect(amberOf(raid)).toBe(simulated.raidWon + Math.floor(12 / simulated.killsPerAmber));
    expect(amberOf({ ...raid, won: false })).toBe(0);
    expect(amberOf(raid)).toBeGreaterThan(amberOf(hunt));
    const repelled: GameEvent = {
      type: "attackRepelled",
      at: T0,
      rival: "o:3",
      troopsLost: 0,
      battle: battle(10, 0),
    };
    expect(amberOf(repelled)).toBe(simulated.defenseWon + Math.floor(10 / simulated.killsPerAmber));
  });

  it("un adversaire humain rapporte plus qu'un organisme simulé, en attaque comme en défense", () => {
    const human = rules.human;
    const duel: GameEvent = { ...raid, versus: true };
    expect(amberOf(duel)).toBe(human.raidWon + Math.floor(12 / human.killsPerAmber));
    expect(amberOf(duel)).toBeGreaterThan(amberOf(raid));
    expect(amberOf({ ...duel, won: false })).toBe(0);
    const repelled: GameEvent = {
      type: "attackRepelled",
      at: T0,
      rival: "o:3",
      troopsLost: 0,
      battle: battle(10, 0),
    };
    const byHuman = { ...repelled, versus: true } as GameEvent;
    expect(amberOf(byHuman)).toBe(human.defenseWon + Math.floor(10 / human.killsPerAmber));
    expect(amberOf(byHuman)).toBeGreaterThan(amberOf(repelled));
  });

  it("le bilan des combats ajoute l'ambre à la réserve des héros", () => {
    const state = createPlayer(7, T0, T0, WORLD);
    const after = trackFights(state, [hunt, raid]);
    expect(after.heroes.amber).toBe(amberOf(hunt) + amberOf(raid));
    expect(after.daily).toEqual(state.daily);
    expect(trackFights(state, [])).toBe(state);
  });
});

describe("l'Emballeur et l'Estomac retirés (ADR 0135)", () => {
  const rich = (): PlayerState => {
    const base = createPlayer(7, T0, T0, WORLD);
    return {
      ...base,
      tier: 12,
      resources: { sugar: 10 ** 6 * MICRO, bricks: 10 ** 6 * MICRO, proteins: 10 ** 6 * MICRO },
      organelles: { ...base.organelles, nucleus: 10, golgi: 3, lysosome: 2 },
    };
  };

  it("ne se bâtissent plus, ne s'améliorent plus, même au plus haut palier", () => {
    const fresh = { ...rich(), organelles: { ...rich().organelles, golgi: 0, lysosome: 0 } };
    for (const organelle of RETIRED_ORGANELLES) {
      expect(applyOrder(fresh, { type: "build", organelle }, T0 + 1)).toMatchObject({
        error: "locked",
      });
      expect(applyOrder(rich(), { type: "upgrade", organelle }, T0 + 1)).toMatchObject({
        error: "locked",
      });
    }
    expect(applyOrder(rich(), { type: "upgrade", organelle: "wall" }, T0 + 1)).toMatchObject({
      error: "notBuilt",
    });
  });

  it("un niveau déjà bâti reste dans la partie, mais n'agit plus", () => {
    const state = rich();
    const none = { ...state, organelles: { ...state.organelles, golgi: 0, lysosome: 0 } };
    expect(modifierPercent(state, "gather")).toBe(modifierPercent(none, "gather"));
    expect(modifierPercent(state, "huntProteins")).toBe(modifierPercent(none, "huntProteins"));
    const again = deserializeState(serializeState(state));
    expect(again.organelles.golgi).toBe(3);
    expect(again.organelles.lysosome).toBe(2);
  });

  it("l'APEX ne les demande pas", () => {
    const needs = apexNeeds(rich()).map((need) => need.organelle);
    for (const organelle of RETIRED_ORGANELLES) expect(needs).not.toContain(organelle);
    expect(needs).toContain("wall");
    expect(BALANCE.apex.allBuildingsLevel).toBeGreaterThan(0);
  });
});

describe("une partie d'avant les héros (version 26)", () => {
  it("reçoit les dix coffres d'arrivée, sans rien perdre d'autre", () => {
    const state = deserializeState(SAVE_V26);
    expect(state.version).toBe(34);
    expect(state.heroes.chests).toBe(HEROES.arrivalChests);
    expect(state.heroes.arrival).toBe(HEROES.arrivalChests);
    expect(state.heroes.owned).toEqual({});
    expect(deserializeState(serializeState(state))).toEqual(state);
  });

  it("une nouvelle saison repart de zéro : une partie neuve n'a que ses coffres d'arrivée", () => {
    const next = createPlayer(9, T0 + 30 * DAY_MS, T0 + 30 * DAY_MS, WORLD);
    expect(next.heroes).toMatchObject({ amber: 0, chests: 10, opened: 0, owned: {} });
  });
});
