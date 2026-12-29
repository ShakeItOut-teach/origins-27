import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  partyOf,
  seasonEndsAt,
  sortieSlots,
  visiblePlaces,
  visiblePrey,
} from "./index";
import type { PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const SECOND = 1000;
const WORLDS = [10, 17, 24, 31, 38, 45].map((worldSeed, index) => ({ worldSeed, slot: 4 + index }));

function gatherer(world: (typeof WORLDS)[number]): PlayerState {
  const born = createPlayer(7, SEASON, SEASON, world);
  return {
    ...born,
    ...{ tier: 4, autoHarvest: true, firstHour: null, energyAt: SEASON, nextRaidAt: null },
    counters: { ...born.counters, harvests: 10, mapHarvests: 5, organellesBuilt: 4 },
    organelles: { ...born.organelles, vacuole: 4, nursery: 2 },
    resources: { sugar: 100 * MICRO, bricks: 100 * MICRO, proteins: 100 * MICRO },
    troops: partyOf({ hunter: 40 }),
  };
}

function full(state: PlayerState, band: number): PlayerState | null {
  const { worldSeed, slot, now } = state;
  const place = visiblePlaces(worldSeed, slot).find((entry) => entry.band === band);
  let current = state;
  const send = (order: Parameters<typeof applyOrder>[1]): void => {
    const step = applyOrder(current, order, now);
    if (step.ok) current = step.state;
  };
  if (place !== undefined) send({ type: "sendExpedition", place: place.id });
  for (const prey of [...visiblePrey(worldSeed, slot)].reverse())
    send({ type: "sendHunt", prey: prey.id, party: partyOf({ hunter: 15 }) });
  return current.sorties.length === BALANCE.sorties.places ? current : null;
}

function freedAt(state: PlayerState): number {
  let current = state;
  while (current.sorties.length === state.sorties.length)
    current = advance(current, current.now + SECOND).state;
  return current.now;
}

const READS = 50;

function readable(state: PlayerState): PlayerState {
  let reads = 0;
  return Object.defineProperty({ ...state }, "autoHarvest", {
    enumerable: true,
    get: () => {
      reads += 1;
      if (reads > READS) throw new Error("le calcul ne finit pas");
      return true;
    },
  });
}

const quiet = ({ worldSeed, slot }: PlayerState): PlayerState["placeReadyAt"] =>
  Object.fromEntries(
    visiblePlaces(worldSeed, slot)
      .filter((place) => place.band < 2)
      .map((place) => [place.id, SEASON + 20 * 60 * SECOND]),
  );
const heap = 1_000_000 * MICRO;

describe("la place promise est celle qui se libère vraiment (ADR 0236)", () => {
  const cases: readonly (readonly [string, (state: PlayerState) => Partial<PlayerState>])[] = [
    ["des lieux libres et l'énergie pleine", () => ({ energy: BALANCE.energy.max })],
    ["une énergie qui ne paie que le lieu le plus proche", () => ({ energy: 1 })],
    [
      "les lieux proches au repos",
      (state) => ({ energy: BALANCE.energy.max, placeReadyAt: quiet(state) }),
    ],
    [
      "la réserve pleine",
      () => ({
        energy: BALANCE.energy.max,
        resources: { sugar: heap, bricks: heap, proteins: 0 },
      }),
    ],
  ];

  it.each(cases)("%s", (_name, change) => {
    let seen = 0;
    for (const world of WORLDS)
      for (const band of [0, 1, 2]) {
        const sent = full(gatherer(world), band);
        if (sent === null) continue;
        seen += 1;
        const state = { ...sent, ...change(sent) };
        const { nextBackAt } = sortieSlots(state);
        expect(nextBackAt, `${String(world.worldSeed)}/${String(band)}`).toBe(freedAt(state));
      }
    expect(seen).toBeGreaterThan(3);
  });
});

describe("la saison se ferme pendant que des groupes sont dehors", () => {
  it.each(["ouverte", "fermée"])(
    "une marche qui rentre après la fermeture a son heure, saison %s",
    (season) => {
      const [world] = WORLDS;
      if (world === undefined) throw new Error("monde attendu");
      const born = gatherer(world);
      const end = seasonEndsAt(born);
      const now = season === "ouverte" ? end - 60 * SECOND : end;
      const sent = full({ ...born, now, energyAt: now, energy: BALANCE.energy.max }, 1);
      if (sent === null) throw new Error("trois sorties attendues");
      const sorties = sent.sorties.map((trip, index) => {
        const late = { startedAt: now, returnsAt: end + (3 - index) * 60 * SECOND };
        return trip.type === "hunt"
          ? { ...trip, ...late, resolveAt: end + SECOND }
          : { ...trip, ...late };
      });
      const { nextBackAt } = sortieSlots(readable({ ...sent, sorties }));
      expect(nextBackAt).toBe(end + 60 * SECOND);
    },
  );
});
