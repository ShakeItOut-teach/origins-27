import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  firstSortie,
  partyOf,
  reachableRivals,
  visiblePlaces,
  visiblePrey,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order, TutorialId } from "@o27/data";
import { ORGANELLE_IDS, TUTORIAL_IDS } from "@o27/data";
import { arrivalChestOpened, tutorialGoal, tutorialTimely } from "./tutorialGoals";

/**
 * Le but de chaque tuto, lu dans la partie : un cas « atteint » et un cas « pas atteint » par but,
 * les cas « atteint » obtenus par de vrais ordres du moteur quand c'est possible.
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 6 * DAY_MS;
const WORLD = { worldSeed: 27, slot: 4 };
const rich = 5_000 * MICRO;

/** Un joueur du palier 6, riche, avec une Pouponnière et des cellules, rien en route. */
function player(): PlayerState {
  const base = createPlayer(7, SEASON, NOW, WORLD);
  return {
    ...base,
    tier: 6,
    energy: 50,
    organelles: { ...base.organelles, nucleus: 3, nursery: 1, mitochondrion: 2 },
    troops: partyOf({ hunter: 3 }),
    resources: { sugar: rich, bricks: rich, proteins: 100 * MICRO },
  };
}

/** Le même, son Noyau encore au niveau de départ et sa rotation faite. */
function nucleusOne(): PlayerState {
  const state = player();
  // Sa ligne de rotation bâtie au niveau 1 : chaque organite à 1, le Noyau compris.
  const organelles = ORGANELLE_IDS.reduce((all, id) => ({ ...all, [id]: 1 }), state.organelles);
  return { ...state, organelles };
}

function armed(): PlayerState {
  const state = player();
  const levels = { nursery: 4, reticulum: 4, symbiosome: 4, ribosome: 4 };
  return { ...state, organelles: { ...state.organelles, ...levels } };
}

/** Un joueur tout neuf : rien n'est fait. */
const fresh = createPlayer(1, 0, 1000);

function after(state: PlayerState, ...orders: Order[]): PlayerState {
  return orders.reduce((current, order) => {
    const result = applyOrder(current, order, current.now);
    if (!result.ok) throw new Error(`ordre refusé : ${result.error}`);
    return result.state;
  }, state);
}

function first<T>(list: readonly T[]): T {
  const found = list[0];
  if (found === undefined) throw new Error("cible attendue");
  return found;
}

const PLACE = first(visiblePlaces(WORLD.worldSeed, WORLD.slot)).id;
const PREY = first(visiblePrey(WORLD.worldSeed, WORLD.slot)).id;
const RIVAL = first(reachableRivals(player()).filter((rival) => !rival.human)).id;
const ONE = partyOf({ hunter: 1 });

/** Pour chaque but : une partie où il n'est pas atteint, une où il l'est. */
const CASES: Readonly<Partial<Record<TutorialId, readonly [PlayerState, PlayerState]>>> = {
  Heroes: [fresh, { ...fresh, heroes: { ...fresh.heroes, arrival: fresh.heroes.arrival - 1 } }],
  Build: [fresh, after(player(), { type: "build", organelle: "cilia" })],
  Mutate: [fresh, { ...fresh, counters: { ...fresh.counters, mutationsChosen: 1 } }],
  Bricks: [fresh, after(player(), { type: "build", organelle: "ribosome" })],
  Nucleus: [fresh, after(nucleusOne(), { type: "upgrade", organelle: "nucleus" })],
  Expedition: [player(), after(player(), { type: "sendExpedition", place: PLACE })],
  Divide: [
    { ...player(), troops: partyOf() },
    after({ ...player(), troops: partyOf() }, { type: "trainTroop", troop: "hunter", count: 1 }),
  ],
  Hunt: [player(), after(player(), { type: "sendHunt", prey: PREY, party: ONE })],
  AutoHarvest: [player(), after(player(), { type: "setAutoHarvest", on: true })],
  BuildQueue: [
    after(player(), { type: "build", organelle: "cilia" }),
    after(
      player(),
      { type: "build", organelle: "cilia" },
      { type: "upgrade", organelle: "mitochondrion" },
    ),
  ],
  Attack: [player(), after(player(), { type: "sendRaid", rival: RIVAL, party: ONE })],
  Night: [player(), after(player(), { type: "setNight", minute: 22 * 60 })],
  RankTwo: [armed(), after(armed(), { type: "researchRank" })],
};

describe("le tuto du niveau 2 attend que sa recherche puisse partir (ADR 0200)", () => {
  it("un organite en retard : il attend ; les organites au niveau : il peut commencer", () => {
    expect(tutorialTimely("RankTwo", player())).toBe(false);
    expect(tutorialTimely("RankTwo", armed())).toBe(true);
    expect(tutorialTimely("Ocean", player())).toBe(true);
  });

  it("le niveau 2 déjà acquis : son but est atteint, il ne demande pas la recherche suivante", () => {
    expect(tutorialGoal("RankTwo", { ...armed(), troopRank: 2 })).toBe(true);
  });
});

describe("le but d'un tuto, lu dans la partie", () => {
  for (const [id, pair] of Object.entries(CASES)) {
    it(`« ${id} » : pas atteint, puis atteint`, () => {
      const tutorial = TUTORIAL_IDS.find((entry) => entry === id);
      if (tutorial === undefined) throw new Error(`tuto inconnu : ${id}`);
      expect(tutorialGoal(tutorial, pair[0])).toBe(false);
      expect(tutorialGoal(tutorial, pair[1])).toBe(true);
    });
  }

  it("chaque tuto qui a un but a ses deux cas ici", () => {
    const withGoal = TUTORIAL_IDS.filter((id) => tutorialGoal(id, fresh) !== null);
    expect(withGoal.sort()).toEqual(Object.keys(CASES).sort());
  });

  it("« Bâtir le Réticulum » : en file ou bâti compte aussi ; le chantier d'un autre, non", () => {
    const queued = {
      ...fresh,
      buildQueue: [{ organelle: "ribosome" as const, toLevel: 1, paid: { sugar: 0, bricks: 0 } }],
    };
    expect(tutorialGoal("Bricks", queued)).toBe(true);
    const built = { ...fresh, organelles: { ...fresh.organelles, ribosome: 1 } };
    expect(tutorialGoal("Bricks", built)).toBe(true);
    const other = { ...fresh, construction: { ...nucleusBuild(), organelle: "cilia" as const } };
    expect(tutorialGoal("Bricks", other)).toBe(false);
  });

  it("« Monter le Noyau » : le Noyau de départ (niveau 1) ne compte pas, le niveau 2 si", () => {
    expect(fresh.organelles.nucleus).toBe(1);
    const two = { ...fresh, organelles: { ...fresh.organelles, nucleus: 2 } };
    expect(tutorialGoal("Nucleus", two)).toBe(true);
  });

  it("« Envoyer une récolte » : une récolte déjà rentrée compte", () => {
    const back = { ...fresh, counters: { ...fresh.counters, mapHarvests: 1 } };
    expect(tutorialGoal("Expedition", back)).toBe(true);
  });

  it("« Attaquer » : une attaque subie ne le fait pas (seul son propre pillage compte)", () => {
    const defended = { ...player(), counters: { ...player().counters, rivalFights: 3 } };
    expect(tutorialGoal("Attack", defended)).toBe(false);
  });

  it("« Attaquer » : une attaque partie avant le tuto, rentrée ou annulée, le fait ; une chasse, non", () => {
    const sent = after({ ...player(), energy: 0 }, { type: "sendRaid", rival: RIVAL, party: ONE });
    const home = advance(sent, sent.now + 3_600_000).state;
    expect(firstSortie(home, "raid")).toBeNull();
    expect(tutorialGoal("Attack", home)).toBe(true);
    const called = after(sent, { type: "cancelRaid" });
    expect(tutorialGoal("Attack", advance(called, sent.now + 60_000).state)).toBe(true);
    const [, hunting] = CASES.Hunt ?? [];
    if (hunting === undefined) throw new Error("chasse attendue");
    expect(tutorialGoal("Attack", hunting)).toBe(false);
  });

  it("« Espionner » ne se lit pas dans la partie : une sonde perdue le finit par son événement", () => {
    expect(tutorialGoal("Spy", player())).toBeNull();
  });
});

describe("le premier coffre d'arrivée ouvert (ADR 0147)", () => {
  it("une partie neuve : faux ; un coffre ouvert : vrai, et c'est le but du tuto Héros", () => {
    const born = createPlayer(1, 0, 0);
    const opened = { ...born, heroes: { ...born.heroes, arrival: born.heroes.arrival - 1 } };
    expect(arrivalChestOpened(born)).toBe(false);
    expect(arrivalChestOpened(opened)).toBe(true);
    expect(tutorialGoal("Heroes", opened)).toBe(true);
  });
});

function nucleusBuild(): NonNullable<PlayerState["construction"]> {
  return { organelle: "nucleus", toLevel: 2, endsAt: 5000, durationMs: 5000, helped: false };
}
