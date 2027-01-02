import { BALANCE, HEROES, HERO_IDS, HERO_SLOTS } from "@o27/data";
import type { BannerId, HeroId, HeroSlot, Order } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { formerSave, inThisVersion, withoutCounter } from "./save-former.fixture";
import { SAVE_V33_HALF_INSTANT } from "./saves.fixture";
import { firstSortie } from "./sorties";
import { slotAccepts } from "./heroes";
import { NOW, SEASON, banner } from "./versus.fixture";
import {
  DAY_MS,
  advance,
  applyOrder,
  capacity,
  createPlayer,
  deserializeState,
  humanCard,
  isAlly,
  oceanEvents,
  oceanPredators,
  oceanRivals,
  partyOf,
  playerDeposits,
  reachableRivals,
  resolveDuel,
  serializeState,
  visiblePlaces,
  visiblePrey,
  withCrowd,
} from "./index";
import type { PlayerState } from "./index";

const WORLD = 27;
const ATTACK = "00000000-0000-4000-8000-000000000001";
const PARTY = partyOf({ hunter: 40 });
const DEPARTURES = [
  "sendHunt",
  "huntPredator",
  "huntLeviathan",
  "sendRaid",
  "raidHuman",
  "reinforceAlly",
  "gather",
  "sendExpedition",
] as const;
type Departure = (typeof DEPARTURES)[number];

interface Setup {
  readonly hero: HeroId;
  readonly place: HeroSlot;
  readonly level: number;
  readonly stars: number;
  readonly current: number;
  readonly nucleus: number;
  readonly pick: number;
}

const BASILOSAURUS: Setup = {
  hero: "heros-basilosaurus",
  place: "offense",
  level: 2,
  stars: 0,
  current: 0,
  nucleus: 4,
  pick: 0,
};

function human(seed: number, slot: number, flag: BannerId): PlayerState {
  const born = createPlayer(seed, SEASON, NOW, { worldSeed: WORLD, slot });
  const ready: PlayerState = {
    ...born,
    tier: 9,
    firstRaidDone: true,
    energy: BALANCE.energy.max,
    mutations: ["thrift"],
    organelles: { ...born.organelles, vacuole: 30, receptor: 5, symbiosome: 1 },
    troops: PARTY,
    shieldUntil: 0,
    nextRaidAt: NOW + 30 * DAY_MS,
  };
  const half = (id: "sugar" | "bricks" | "proteins"): number => Math.floor(capacity(ready, id) / 2);
  const rich = advance(
    {
      ...ready,
      resources: { sugar: half("sugar"), bricks: half("bricks"), proteins: half("proteins") },
    },
    NOW,
  ).state;
  if (rich.alliance === null) throw new Error("alliance attendue");
  return { ...rich, alliance: { ...rich.alliance, banner: flag } };
}

const ALONE = human(7, 4, banner(0));
const NEIGHBOURS = oceanRivals(ALONE).filter((rival) => !rival.human);
const FOE = human(8, Number(NEIGHBOURS[0]?.id.slice(2)), banner(1));
const ALLY = human(9, Number(NEIGHBOURS[1]?.id.slice(2)), banner(0));
const HOME = withCrowd(ALONE, { cards: [humanCard(FOE), humanCard(ALLY)] });

function led(setup: Setup): PlayerState {
  const { hero, place, level, stars, current, nucleus } = setup;
  const slot = slotAccepts(HEROES.heroes[hero].role, place)
    ? place
    : place === "offense"
      ? "defense"
      : "offense";
  return {
    ...HOME,
    organelles: { ...HOME.organelles, nucleus },
    evolutions: { ...HOME.evolutions, current },
    heroes: { ...HOME.heroes, owned: { [hero]: { level, stars, experience: 0 } }, [slot]: hero },
  };
}

function nth<T>(items: readonly T[], pick: number): T {
  const found = items[pick % Math.max(1, items.length)];
  if (found === undefined) throw new Error("cible attendue");
  return found;
}

const PREDATORS = oceanPredators(WORLD, NOW).filter((entry) => entry.zone === HOME.zone);
const LEVIATHANS = oceanEvents(WORLD, NOW).filter(
  (entry) => entry.kind === "leviathan" && entry.zone === HOME.zone,
);
const SIMULATED = reachableRivals(HOME).filter((rival) => !rival.human && !isAlly(HOME, rival));
const DEPOSITS = playerDeposits(HOME, NOW).filter((deposit) => deposit.zone === HOME.zone);

function orderOf(kind: Departure, pick: number): Order {
  switch (kind) {
    case "sendHunt":
      return { type: kind, prey: nth(visiblePrey(WORLD, HOME.slot), pick).id, party: PARTY };
    case "huntPredator":
      return { type: kind, predator: nth(PREDATORS, pick).id, party: PARTY };
    case "huntLeviathan":
      return { type: kind, event: nth(LEVIATHANS, pick).id, party: PARTY };
    case "sendRaid":
      return { type: kind, rival: nth(SIMULATED, pick).id, party: PARTY };
    case "raidHuman":
      return { type: "sendRaid", rival: `o:${String(FOE.slot)}`, party: PARTY };
    case "reinforceAlly":
      return { type: kind, attack: ATTACK, slot: ALLY.slot, party: PARTY };
    case "gather":
      return { type: kind, deposit: nth(DEPOSITS, pick).id };
    case "sendExpedition":
      return { type: kind, place: nth(visiblePlaces(WORLD, HOME.slot), pick).id };
  }
}

function depart(setup: Setup, kind: Departure): PlayerState {
  const result = applyOrder(led(setup), orderOf(kind, setup.pick), NOW, {
    opponent: FOE,
    attack: { id: ATTACK, slot: ALLY.slot, resolveAt: NOW + DAY_MS },
  });
  if (!result.ok) throw new Error(`${kind} refusé : ${result.error}`);
  return result.state;
}

function fractions(value: unknown, path = ""): string[] {
  if (typeof value === "number") return Number.isSafeInteger(value) ? [] : [path];
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).flatMap(([key, entry]) => fractions(entry, `${path}/${key}`));
}

const setups = fc.record({
  hero: fc.constantFrom(...HERO_IDS),
  place: fc.constantFrom(...HERO_SLOTS),
  level: fc.integer({ min: 1, max: HEROES.maxLevel }),
  stars: fc.integer({ min: 0, max: HEROES.maxStars }),
  current: fc.integer({ min: 0, max: 20 }),
  nucleus: fc.integer({ min: 3, max: 20 }),
  pick: fc.integer({ min: 0, max: 200 }),
});

function halved(state: PlayerState, trip: "hunt" | "raid", keys: readonly string[]): string {
  const raw = JSON.parse(serializeState(state)) as { sorties: Record<string, unknown>[] };
  const sortie = raw.sorties.find((entry) => entry.type === trip);
  if (sortie === undefined) throw new Error("sortie attendue");
  for (const key of keys) sortie[key] = Number(sortie[key]) + 0.5;
  return JSON.stringify(raw);
}

function tripOf(kind: "huntPredator" | "sendRaid"): "hunt" | "raid" {
  return kind === "sendRaid" ? "raid" : "hunt";
}

const BOTH = ["arrivesAt", "resolveAt"] as const;

describe("les départs gardent des instants entiers (B-20)", () => {
  it.each(DEPARTURES)("%s : avec chaque héros, l'état se relit à l'identique", (kind) => {
    fc.assert(
      fc.property(setups, (setup) => {
        const state = depart(setup, kind);
        const text = serializeState(state);
        expect(fractions(JSON.parse(text))).toEqual([]);
        expect(serializeState(deserializeState(text))).toBe(text);
      }),
      { seed: 27, numRuns: 150 },
    );
  });

  it.each(["huntPredator", "sendRaid"] as const)(
    "%s : un trajet d'une durée impaire part à la milliseconde entière et se relit (B-20)",
    (kind) => {
      const odd = Array.from({ length: 20 }, (_, pick) =>
        depart({ ...BASILOSAURUS, pick }, kind),
      ).find((one) => {
        const trip = firstSortie(one, tripOf(kind));
        return trip !== null && (trip.returnsAt - trip.startedAt) % 2 === 1;
      });
      const state = odd ?? depart(BASILOSAURUS, kind);
      const sortie = firstSortie(state, tripOf(kind));
      if (sortie === null) throw new Error("sortie attendue");
      const { startedAt, arrivesAt, resolveAt, returnsAt } = sortie;
      const windowMs = BALANCE.hunt.strikeWindowSeconds * 1000;
      expect((returnsAt - startedAt) % 2).toBe(1);
      expect(arrivesAt).toBe(startedAt + (returnsAt - startedAt - windowMs - 1) / 2);
      expect(resolveAt).toBe(arrivesAt + windowMs);
      expect(serializeState(deserializeState(serializeState(state)))).toBe(serializeState(state));
    },
  );
});

describe("une partie écrite avec une demi-milliseconde se relit et son groupe rentre (B-20)", () => {
  it("celle qu'a écrite le moteur en ligne, avec un Basilosaurus de niveau 2", () => {
    expect(SAVE_V33_HALF_INSTANT).toContain(
      '"arrivesAt":1800820993036.5,"resolveAt":1800821001036.5',
    );
    const state = deserializeState(SAVE_V33_HALF_INSTANT);
    expect(formerSave(serializeState(state), 33)).toBe(
      inThisVersion(withoutCounter(SAVE_V33_HALF_INSTANT))
        .replace("993036.5", "993036")
        .replace("1001036.5", "1001036"),
    );
    const raid = firstSortie(advance(state, 1_800_821_001_036).state, "raid");
    if (raid === null) throw new Error("attaque attendue");
    expect(raid.outcome).not.toBeNull();
    const home = advance(state, 1_800_821_194_073).state;
    expect(home.sorties).toEqual([]);
    expect(home.reports[0]).toMatchObject({ kind: "raid", at: 1_800_821_194_073 });
    expect(fractions(JSON.parse(serializeState(home)))).toEqual([]);
  });

  it.each(["huntPredator", "sendRaid"] as const)("%s : le combat se joue à son heure", (kind) => {
    const trip = tripOf(kind);
    const state = depart(BASILOSAURUS, kind);
    const again = deserializeState(halved(state, trip, BOTH));
    expect(serializeState(again)).toBe(serializeState(state));
    const due = firstSortie(state, trip)?.resolveAt ?? 0;
    const fought = advance(again, due).state;
    const sortie = firstSortie(fought, trip);
    if (sortie === null) throw new Error("sortie attendue");
    expect(sortie.outcome).not.toBeNull();
    const home = advance(fought, sortie.returnsAt).state;
    expect(home.sorties).toEqual([]);
    expect(fractions(JSON.parse(serializeState(home)))).toEqual([]);
  });

  it("une attaque contre un humain se relit et se règle", () => {
    const state = depart(BASILOSAURUS, "raidHuman");
    const attacker = withCrowd(deserializeState(halved(state, "raid", BOTH)), { cards: [] });
    const result = resolveDuel({ attack: ATTACK, attacker, defender: FOE, helpers: [] });
    expect(result.summary).not.toBeNull();
    for (const side of [result.attacker.state, result.defender.state]) {
      expect(fractions(JSON.parse(serializeState(side)))).toEqual([]);
    }
  });

  it("une attaque contre un humain que le serveur n'a jamais jouée rentre sans perte", () => {
    const state = depart(BASILOSAURUS, "raidHuman");
    const again = deserializeState(halved(state, "raid", BOTH));
    const home = advance(again, NOW + DAY_MS);
    expect(home.events.some((event) => event.type === "raidBounced")).toBe(true);
    expect(home.state.sorties).toEqual([]);
    expect(home.state.troops.hunter).toBe(PARTY.hunter);
    expect(fractions(JSON.parse(serializeState(home.state)))).toEqual([]);
  });

  it("n'ouvre la porte à rien d'autre", () => {
    const state = depart(BASILOSAURUS, "sendRaid");
    const refused = (key: string, value: unknown): void => {
      const raw = JSON.parse(serializeState(state)) as { sorties: Record<string, unknown>[] };
      raw.sorties = raw.sorties.map((sortie) => ({ ...sortie, [key]: value }));
      expect(() => deserializeState(JSON.stringify(raw)), `${key} ${String(value)}`).toThrow(
        "sauvegarde invalide : attaque",
      );
    };
    for (const key of BOTH) {
      for (const value of [NOW + 0.25, -0.5, -1, 2 ** 60, 1e300, null, "1.5", undefined]) {
        refused(key, value);
      }
    }
    for (const key of ["startedAt", "returnsAt", "power", "sugar", "energy", "restMs"]) {
      refused(key, 10.5);
    }
  });
});
