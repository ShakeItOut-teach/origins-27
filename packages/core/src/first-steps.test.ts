import { BALANCE, FIRST_TROOP_COUNT, HEROES, MAX_RELEASED_TIER, UNLOCKS } from "@o27/data";
import type { BoostTarget, Order, TutorialId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  advance,
  applyOrder,
  boostChoices,
  capacity,
  createPlayer,
  deserializeState,
  isNewcomer,
  levelCost,
  partyOf,
  raidOffer,
  reachableRivals,
  serializeState,
  visiblePlaces,
  visiblePrey,
} from "./index";
import type { GameEvent, PlayerState } from "./index";
import { questReady } from "./quests";
import { heldTier } from "./unlock";
import { placeOffer, preyOffer } from "./world";

const START = 1_800_000_000_000;
const WAIT_MS = 30_000;

class Beginner {
  state: PlayerState;
  waited: number[] = [];

  constructor(seed: number) {
    this.state = createPlayer(seed, START, START, { worldSeed: 5, slot: seed % 400 });
  }

  send(order: Order): readonly GameEvent[] {
    const result = applyOrder(this.state, order, this.state.now);
    if (!result.ok) throw new Error(`${JSON.stringify(order)} : ${result.error}`);
    this.state = result.state;
    return result.events;
  }

  finish(target: BoostTarget): void {
    const choice = boostChoices(this.state, target).at(-1);
    if (choice?.goal !== "finish") throw new Error(`« Finir » attendu : ${target}`);
    this.send(choice.order);
  }

  learn(tutorial: TutorialId): void {
    this.send({ type: "claimTutorial", tutorial });
  }

  wait(ms: number): void {
    this.waited.push(ms);
    this.state = advance(this.state, this.state.now + ms).state;
  }

  raise(organelle: "mitochondrion" | "ribosome" | "nursery" | "symbiosome"): void {
    this.send({ type: "build", organelle });
    this.finish("construction");
  }
}

function toCentrosome(seed: number): Beginner {
  const player = new Beginner(seed);
  player.raise("mitochondrion");
  player.learn("Build");
  player.raise("ribosome");
  player.learn("Bricks");
  expect(player.state.tier).toBe(1);
  player.send({ type: "upgrade", organelle: "nucleus" });
  player.finish("construction");
  player.learn("Nucleus");
  expect(player.state.tier).toBe(2);
  player.raise("nursery");
  return player;
}

function toHeroes(seed: number): Beginner {
  const player = toCentrosome(seed);
  player.send({ type: "trainTroop", troop: "hunter", count: FIRST_TROOP_COUNT });
  player.finish("training");
  player.learn("Divide");
  expect(player.state.tier).toBe(3);
  const place = visiblePlaces(player.state.worldSeed, player.state.slot).find(
    ({ kind }) => kind === "sugarCluster",
  );
  if (place === undefined) throw new Error("un lieu d'ATP attendu");
  const { durationMs } = placeOffer(place, player.state);
  player.send({ type: "sendExpedition", place: place.id });
  player.wait(durationMs);
  player.learn("Expedition");
  expect(player.state.tier).toBe(4);
  player.raise("symbiosome");
  return player;
}

describe("les premiers pas, joués par le moteur (ADR 0279)", () => {
  it.each([1, 7, 42, 99, 1234, 777_777])(
    "partie %i : jamais à court, jamais plus de 30 secondes d'attente, toujours des quêtes et des victoires",
    (seed) => {
      const player = toHeroes(seed);
      expect(player.state.heroes.chests).toBe(20);
      player.send({ type: "openHeroChest", count: 10 });
      player.send({ type: "openHeroChest", count: 10 });
      expect(player.state.quests?.items.some(questReady)).toBe(true);
      const cells = Object.values(player.state.heroes.cells);
      expect(cells.some((count) => count > 0)).toBe(true);

      const prey = visiblePrey(player.state.worldSeed, player.state.slot).find(
        ({ band }) => band === 0,
      );
      if (prey === undefined) throw new Error("une proie attendue");
      const party = partyOf({ hunter: player.state.troops.hunter });
      const { durationMs } = preyOffer(prey, player.state);
      player.send({ type: "sendHunt", prey: prey.id, party });
      player.wait(durationMs);
      expect(player.state.counters.huntsWon).toBe(1);
      expect(player.state.tier).toBe(5);

      const offers = reachableRivals(player.state)
        .filter((rival) => !rival.human)
        .map((rival) => ({ rival, offer: raidOffer(player.state, rival, player.state.now) }))
        .sort((one, two) => one.offer.guard - two.offer.guard);
      const weakest = offers[0];
      if (weakest === undefined) throw new Error("un Spécimen attendu");
      const army = partyOf({ hunter: player.state.troops.hunter });
      player.send({ type: "sendRaid", rival: weakest.rival.id, party: army });
      expect(isNewcomer(player.state)).toBe(true);
      player.wait(weakest.offer.durationMs);
      expect(player.state.reports.find(({ kind }) => kind === "raid")?.won).toBe(true);
      expect(player.state.firstRaidDone).toBe(true);
      expect(Math.max(...player.waited)).toBeLessThanOrEqual(WAIT_MS);
      expect(player.state.mutations).toEqual([]);
    },
  );

  it("une deuxième récolte partie avant le premier retour garde sa durée ordinaire", () => {
    const first = BALANCE.expedition.firstSeconds * 1000;
    const state: PlayerState = { ...toCentrosome(7).state, tier: 3 };
    const places = visiblePlaces(state.worldSeed, state.slot);
    for (const place of places) expect(placeOffer(place, state).durationMs).toBe(first);
    const far = places.at(-1);
    if (far === undefined) throw new Error("un lieu attendu");
    const send = (from: PlayerState, order: Order): PlayerState => {
      const result = applyOrder(from, order, from.now);
      if (!result.ok) throw new Error(result.error);
      return result.state;
    };
    const sent = send(state, { type: "sendExpedition", place: far.id });
    const [trip] = sent.sorties;
    expect((trip?.returnsAt ?? 0) - sent.now).toBe(first);
    expect(placeOffer(far, sent).durationMs).toBe(first);
    for (const place of places.filter(({ id }) => id !== far.id))
      expect(placeOffer(place, sent).durationMs).toBe(placeOffer(place).durationMs);
    const undone = send(advance(sent, sent.now + 5_000).state, {
      type: "cancelExpedition",
      target: far.id,
    });
    const [near] = places;
    if (near === undefined) throw new Error("un lieu attendu");
    expect(placeOffer(near, undone).durationMs).toBe(first);
  });

  it("les trajets courts ne servent qu'une fois, et jamais à une partie plus avancée", () => {
    const { state } = toCentrosome(7);
    const place = visiblePlaces(state.worldSeed, state.slot)[0];
    const prey = visiblePrey(state.worldSeed, state.slot).find(({ band }) => band === 0);
    if (place === undefined || prey === undefined) throw new Error("un lieu et une proie attendus");
    const first = BALANCE.expedition.firstSeconds * 1000;
    const hunt = BALANCE.hunt.firstSeconds * 1000;
    expect(placeOffer(place, state).durationMs).toBe(first);
    expect(preyOffer(prey, state).durationMs).toBe(hunt);
    const later = { ...state, tier: 6 };
    expect(placeOffer(place, later).durationMs).toBe(placeOffer(place).durationMs);
    expect(preyOffer(prey, later).durationMs).toBeGreaterThan(hunt);
    const done = { ...state, counters: { ...state.counters, mapHarvests: 1, huntsWon: 1 } };
    expect(placeOffer(place, done).durationMs).toBe(placeOffer(place).durationMs);
    expect(preyOffer(prey, done).durationMs).toBeGreaterThan(hunt);
  });
});

describe("la première attaque, à tout palier (ADR 0279)", () => {
  it("né au jour 11, la première attaque revient en 24 secondes au plus", () => {
    const late = createPlayer(7, START, START + 11 * DAY_MS, { worldSeed: 5, slot: 4 });
    const state = { ...late, tier: 9 };
    const robots = reachableRivals(state).filter((rival) => !rival.human);
    expect(robots.length).toBeGreaterThan(0);
    const longest = (from: PlayerState): number =>
      Math.max(...robots.map((rival) => raidOffer(from, rival, from.now).durationMs));
    expect(longest(state)).toBeLessThanOrEqual(24_000);
    expect(longest({ ...state, firstRaidDone: true })).toBeGreaterThan(60_000);
  });
});

describe("sans guide ni cadeau, personne n'est coincé (ADR 0279)", () => {
  it("arrivé tard dans la saison, chaque prix du départ tient dans la réserve nue", () => {
    const late = START + 18 * DAY_MS;
    const born = createPlayer(3, START, late, { worldSeed: 5, slot: 9 });
    const room = { sugar: capacity(born, "sugar"), bricks: capacity(born, "bricks") };
    const steps = [
      ["mitochondrion", 1],
      ["ribosome", 1],
      ["nucleus", 2],
      ["nursery", 1],
      ["symbiosome", 1],
    ] as const;
    for (const [organelle, level] of steps) {
      const price = levelCost(born, organelle, level);
      expect([organelle, price.sugar <= room.sugar, price.bricks <= room.bricks]).toEqual([
        organelle,
        true,
        true,
      ]);
    }
  });
});

describe("une partie commencée avant le nouveau départ (ADR 0279)", () => {
  const former = (tier: number, patch: Partial<PlayerState>): PlayerState => {
    const base = createPlayer(7, START, START, { worldSeed: 5, slot: 4 });
    const organelles = { ...base.organelles, symbiosome: 1, ...patch.organelles };
    return { ...base, boostMs: 0, startBoostMs: 0, tier, ...patch, organelles };
  };

  it("garde tout ce qu'elle avait : coffres ouverts, gènes choisis, bâtiments posés", () => {
    const base = createPlayer(7, START, START);
    const opened = former(0, { heroes: { ...base.heroes, arrival: 0, chests: 0, opened: 20 } });
    const chosen = former(3, {
      mutations: ["thrift"],
      counters: { ...base.counters, mutationsChosen: 1 },
    });
    const built = former(2, { organelles: { ...base.organelles, vacuole: 1, cilia: 1 } });
    for (const state of [opened, chosen]) expect(heldTier(state)).toBe(4);
    expect(heldTier(built)).toBe(3);
    for (const state of [opened, chosen, built]) {
      const read = advance(deserializeState(serializeState(state)), START + 1000).state;
      expect(read.tier).toBeGreaterThanOrEqual(Math.max(state.tier, heldTier(state)));
      expect(read.organelles).toEqual(state.organelles);
      expect(read.mutations).toEqual(state.mutations);
      expect(read.heroes).toEqual(state.heroes);
    }
  });

  it("le palier atteint ne redescend jamais", () => {
    for (let tier = 0; tier <= MAX_RELEASED_TIER; tier += 1) {
      const state = former(tier, {});
      expect(advance(state, START + DAY_MS).state.tier).toBeGreaterThanOrEqual(tier);
    }
  });
});

describe("l'ordre du départ vient de la table de déblocage (ADR 0279)", () => {
  it("production, Noyau, troupes, carte, héros, rivaux : un élément avant le suivant", () => {
    const order = ["buildSlots", "upgradeButton", "troops", "map", "heroes", "rivals"] as const;
    const tiers = order.map((id) => UNLOCKS.findIndex(({ ui }) => ui.includes(id)));
    expect(tiers).toEqual([0, 1, 2, 3, 4, 5]);
    for (const { minDay } of UNLOCKS.slice(0, 6)) expect(minDay).toBeNull();
    expect(HEROES.arrivalChests).toBeGreaterThan(0);
  });
});
