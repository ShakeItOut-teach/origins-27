// Contrôle de la règle B-22 (docs/regles/backend.md) : rattraper une longue absence coûte un
// nombre borné de tours de la boucle d'`advance`, quelle que soit la file de naissances et
// même longtemps après la fin de la saison. On compte des tours, pas des millisecondes (C-12).
import { BALANCE, OrderSchema, SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { advanceTurn } from "./advance";
import { DAY_MS, MICRO, advance, applyOrder, createPlayer, partyOf, trainMs } from "./index";
import type { PlayerState } from "./index";

/** Le budget fixe : au plus ce nombre de tours pour rattraper l'absence, quelle qu'elle soit. */
const TURN_BUDGET = 500;
/** La plus grosse file de naissances qu'un ordre peut demander. */
const BIGGEST_FILE = 1_000_000;

const SEASON = 1_800_000_000_000;
const WORLD = { worldSeed: 27, slot: 4 };

/** Les tours de boucle qu'il faut pour amener l'état à `now`. */
function turns(state: PlayerState, now: number): number {
  let current = state;
  let count = 0;
  for (let turn = advanceTurn(current, now); turn !== null; turn = advanceTurn(current, now)) {
    current = turn.state;
    count += 1;
  }
  return count;
}

/**
 * Un joueur du dernier palier, au jour `day`, dont la réserve de sucre nourrit une armée qui
 * grossit toute la saison : la plus grosse file permise vient d'être commandée.
 */
function army(day: number, count: number): PlayerState {
  const start = SEASON + (day - 1) * DAY_MS + 12_345;
  const base = createPlayer(7, SEASON, start, WORLD);
  const fed = 3_000_000_000;
  const ready: PlayerState = {
    ...base,
    tier: 12,
    counters: { ...base.counters, harvests: 10, organellesBuilt: 4, mutationsChosen: 1 },
    organelles: { ...base.organelles, vacuole: 5, nursery: 1 },
    resources: { sugar: fed * MICRO, bricks: 1000 * MICRO, proteins: 1000 * MICRO },
    troops: { ...partyOf(), hunter: 50 },
    shieldUntil: 0,
  };
  const settled = advance(ready, start).state;
  const order = { type: "trainTroop", troop: "hunter", count } as const;
  const trained = applyOrder(settled, order, start);
  if (!trained.ok) throw new Error(`commande refusée : ${trained.error}`);
  return trained.state;
}

describe("B-22 : le temps avance d'un bond, à coût borné", () => {
  it("la plus grosse file est bien celle que le schéma des ordres permet", () => {
    const order = { type: "trainTroop", troop: "hunter", count: BIGGEST_FILE };
    expect(OrderSchema.safeParse(order).success).toBe(true);
    expect(OrderSchema.safeParse({ ...order, count: BIGGEST_FILE + 1 }).success).toBe(false);
  });

  // Les deux tests qui suivent rejouent chacun une saison entière : réunis, ils dépassaient la
  // limite de temps quand la machine était chargée.
  it("27 jours d'absence et la plus grosse file de naissances : dans le budget", () => {
    const state = army(1, BIGGEST_FILE);
    const now = state.now + SEASON_DAYS * DAY_MS;
    expect(turns(state, now)).toBeLessThanOrEqual(TURN_BUDGET);
  });

  it("27 jours d'absence et la plus grosse file de naissances : chaque naissance à son heure", () => {
    const state = army(1, BIGGEST_FILE);
    const now = state.now + SEASON_DAYS * DAY_MS;
    // Jusqu'à la fermeture, une cellule fille est née à chaque intervalle, et aucune n'a eu
    // faim ; la partie s'arrête à la fermeture (R-139), quelques secondes avant `now`.
    const caught = advance(state, now);
    const end = SEASON + SEASON_DAYS * DAY_MS;
    expect(caught.state.now).toBe(end);
    const born = caught.events.reduce(
      (sum, event) => sum + (event.type === "troopBorn" ? (event.count ?? 1) : 0),
      0,
    );
    expect(born).toBe(Math.floor((end - state.now) / trainMs(state, "hunter")));
    expect(caught.events.some((event) => event.type === "troopsStarved")).toBe(false);
  });

  it("27 jours d'absence et la file des naissances pleine de petits lots : dans le budget", () => {
    // Derrière le lot en cours, la file pleine (ADR 0096) : des lots de sortes alternées, que
    // rien ne fusionne. Chacun ajoute au plus quelques tours, jamais un par naissance.
    const state = army(1, 3000);
    const paid = { sugar: 0, bricks: 0, proteins: 0 };
    const sorts = ["swift", "hunter"] as const;
    const full: PlayerState = {
      ...state,
      trainingQueue: Array.from({ length: BALANCE.training.queueSize }, (_, index) => ({
        troop: sorts[index % 2] ?? "swift",
        count: 3000,
        paid,
      })),
    };
    const now = state.now + SEASON_DAYS * DAY_MS;
    expect(turns(full, now)).toBeLessThanOrEqual(TURN_BUDGET);
    expect(advance(full, now).state.trainingQueue).toEqual([]);
  });

  it("27 jours d'absence, la file des chantiers pleine (cinq places, lot 3) : dans le budget", () => {
    // La file des chantiers passe de trois à cinq places (ADR 0106) : derrière le chantier en
    // cours, cinq rangs supérieurs qui attendent, et la plus grosse file de naissances.
    expect(BALANCE.buildQueue.size).toBe(5);
    const state = army(1, BIGGEST_FILE);
    const paid = { sugar: 0, bricks: 0 };
    const ids = ["mitochondrion", "ribosome", "cilia", "golgi", "receptor", "wall"] as const;
    const full: PlayerState = {
      ...state,
      organelles: { ...state.organelles, nucleus: 20, vacuole: 18 },
      construction: {
        organelle: "vacuole",
        toLevel: 19,
        endsAt: state.now + DAY_MS,
        durationMs: DAY_MS,
        helped: false,
      },
      buildQueue: ids.slice(0, BALANCE.buildQueue.size).map((organelle) => ({
        organelle,
        toLevel: 1,
        paid,
      })),
    };
    const now = state.now + SEASON_DAYS * DAY_MS;
    expect(turns(full, now)).toBeLessThanOrEqual(TURN_BUDGET);
    const caught = advance(full, now).state;
    expect(caught.buildQueue).toEqual([]);
    expect(caught.construction).toBeNull();
  });

  function splicingToo(state: PlayerState, count: number): PlayerState {
    const lot = {
      troop: "hunter",
      into: "toxic",
      count,
      remaining: count,
      at: state.now,
      price: { sugar: 0, bricks: 0, proteins: 0 },
    } as const;
    const lots = Array.from({ length: BALANCE.splicing.queueSize + 1 }, () => lot);
    const organelles = { ...state.organelles, spliceosome: 1 };
    return { ...state, troopRank: 5, organelles, splicing: { nextAt: state.now + 1000, lots } };
  }

  it.each([1, 7, 20, 21, 3000])(
    "27 jours d'absence, naissances et transformations ensemble, lots de %i : dans le budget",
    (count) => {
      const state = splicingToo(army(1, BIGGEST_FILE), count);
      const now = state.now + SEASON_DAYS * DAY_MS;
      expect(turns(state, now)).toBeLessThanOrEqual(TURN_BUDGET);
    },
  );

  it("les petits lots finissent tous pendant l'absence, les naissances aussi", () => {
    const state = splicingToo(army(1, 3000), 40);
    const now = state.now + SEASON_DAYS * DAY_MS;
    const { state: after, events } = advance(state, now);
    const total = (type: "troopSpliced" | "troopBorn"): number =>
      events.reduce((sum, event) => sum + (event.type === type ? (event.count ?? 1) : 0), 0);
    expect(after.splicing).toBeNull();
    expect(after.training).toBeNull();
    expect([total("troopSpliced"), total("troopBorn")]).toEqual([240, 3000]);
  });

  it("une absence d'un an après la fin de la saison : dans le même budget", () => {
    const state = army(SEASON_DAYS - 1, 2000);
    expect(turns(state, state.now + 365 * DAY_MS)).toBeLessThanOrEqual(TURN_BUDGET);
  });

  it("partir pendant la première heure ne coûte que quelques tours de plus", () => {
    const open = army(1, BIGGEST_FILE);
    const closed: PlayerState = { ...open, energyAt: open.now, firstHour: null };
    const now = open.now + DAY_MS;
    expect(open.energyAt).toBeGreaterThan(open.now);
    expect(turns(open, now) - turns(closed, now)).toBeLessThanOrEqual(5);
  });

  it("entre deux autres événements, toutes les naissances tiennent en un seul événement", () => {
    const open = army(3, 500);
    const state: PlayerState = { ...open, energyAt: open.now, firstHour: null };
    const interval = trainMs(state, "hunter");
    const caught = advance(state, state.now + 100 * interval);
    const births = caught.events.filter((event) => event.type === "troopBorn");
    expect(births).toHaveLength(1);
    expect(births[0]).toMatchObject({ count: 100, at: state.now + 100 * interval });
    expect(caught.state.training?.remaining).toBe(400);
  });

  it("après la fin de la saison, rien n'est plus programmé : la partie s'arrête à la fin", () => {
    const state = army(SEASON_DAYS, 1);
    const end = SEASON + SEASON_DAYS * DAY_MS;
    const caught = advance(state, end + 60 * DAY_MS);
    const late = caught.events.filter((event) => event.at > end);
    expect(late).toEqual([]);
    expect(caught.state.now).toBe(end);
  });
});
