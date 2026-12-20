import { BALANCE, HEROES, RETIRED_ORGANELLES } from "@o27/data";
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
    state = claim(state, 4);
    expect(state.heroes.chests).toBe(5 * HEROES.daily.perQuest + HEROES.daily.allDone);
    state = claim(state, 5);
    expect(state.heroes.chests).toBe(6);
  });

  it("à minuit, les tâches finies mais pas ouvertes donnent leurs coffres, et le sixième", () => {
    const state = withTasks([{ claimed: true }, { claimed: true }, {}, {}, {}, {}]);
    const next = advance(state, T0 + DAY_MS + 1000).state;
    expect(next.heroes.chests).toBe(3 + HEROES.daily.allDone);
    const unfinished = withTasks([{}, {}, {}, {}, { progress: 0 }, {}]);
    expect(advance(unfinished, T0 + DAY_MS + 1000).state.heroes.chests).toBe(4);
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
    expect(state.version).toBe(31);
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
