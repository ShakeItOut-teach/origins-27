import { BALANCE, HEROES, HERO_IDS, HERO_SLOTS, MUTATION_IDS, ORGANELLE_IDS } from "@o27/data";
import type { HeroId, HeroSlot, MutationId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { heroGifts } from "./hero-page";
import { drillMaxLevel } from "./drills";
import { slotAccepts } from "./heroes";
import { resolveHunt } from "./hunt";
import { attackBy } from "./incoming";
import {
  DAY_MS,
  advance,
  applyOrder,
  createPlayer,
  deserializeState,
  modifierPercent,
  partyOf,
  reachableRivals,
  resolveDuel,
  serializeState,
  travelMs,
  visibleRivals,
} from "./index";
import type { PlayerState, Rival } from "./index";
import { firstSortie } from "./sorties";
import { compoundPercent, topLevel } from "./stats";
import { tournamentEntry } from "./tournament-entry";
import { apexPlayer } from "./tournament.fixture";
import type { Escort, Hunt, Raid } from "./types";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 15 * DAY_MS + 12 * HOUR;
const GENE: readonly MutationId[] = ["flagellum"];
const LINEAGE: readonly MutationId[] = ["swiftCilia", "quickDivision", "flagellum"];
const ATTACK = "00000000-0000-4000-8000-000000000003";

function player(mutations: readonly MutationId[], hunters = 4000, slot = 4): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot });
  return {
    ...base,
    tier: 11,
    mutations,
    energy: BALANCE.energy.max,
    troops: partyOf({ hunter: hunters }),
    shieldUntil: 0,
    nextRaidAt: NOW + 20 * DAY_MS,
  };
}

const less = (losses: number, percent: number): number =>
  Math.floor((losses * (100 - percent)) / 100);

function eachWay(lost: (mutations: readonly MutationId[]) => number): void {
  const plain = lost([]);
  expect(plain).toBeGreaterThan(20);
  expect(lost(GENE)).toBe(less(plain, 15));
  expect(lost(LINEAGE)).toBe(less(plain, 23));
}

function huntLosses(state: PlayerState, prey: string, power: number): number {
  const hunt: Hunt = {
    type: "hunt",
    prey,
    kind: "soft",
    power,
    proteins: 0,
    energy: 1,
    restMs: 0,
    party: partyOf({ hunter: 4000 }),
    startedAt: NOW,
    arrivesAt: NOW + HOUR,
    resolveAt: NOW + HOUR,
    returnsAt: NOW + 2 * HOUR,
    outcome: null,
    cancelled: false,
  };
  const away = { ...state, sorties: [hunt] };
  const fought = resolveHunt(away, hunt, NOW + HOUR, false).state;
  return firstSortie(fought, "hunt")?.outcome?.losses.hunter ?? 0;
}

function near(state: PlayerState): Rival {
  const found = reachableRivals(state)[0];
  if (found === undefined) throw new Error("rival attendu");
  return found;
}

function sent(state: PlayerState): PlayerState {
  const party = partyOf({ hunter: 4000 });
  const result = applyOrder(state, { type: "sendRaid", rival: near(state).id, party }, NOW);
  if (!result.ok) throw new Error(`envoi refusé : ${result.error}`);
  return result.state;
}

function flying(state: PlayerState): Raid {
  const raid = firstSortie(state, "raid");
  if (raid === null) throw new Error("attaque attendue");
  return raid;
}

const raidLost = (state: PlayerState): number => flying(state).outcome?.losses.hunter ?? 0;

const AT_ONCE = {
  startedAt: NOW - HOUR,
  arrivesAt: NOW,
  returnsAt: NOW + HOUR,
};

function duel(
  attacker: readonly MutationId[],
  defender: readonly MutationId[],
  helper: readonly MutationId[],
) {
  const party = partyOf({ hunter: 4000 });
  const raid: Raid = {
    ...flying(sent(player(attacker))),
    ...AT_ONCE,
    resolveAt: NOW,
    rival: "o:5",
    party,
    versus: 5,
  };
  const escort: Escort = {
    ...AT_ONCE,
    attack: ATTACK,
    slot: 5,
    party,
    returnsAt: null,
    losses: partyOf(),
    held: false,
  };
  const result = resolveDuel({
    attack: ATTACK,
    attacker: { ...player(attacker), sorties: [raid] },
    defender: player(defender, 4000, 5),
    helpers: [{ ...player(helper, 0, 6), escort }],
  });
  if (result.summary?.fought !== true) throw new Error("combat attendu");
  return result.summary;
}

describe("le Flagelle et la lignée Mobilité épargnent des cellules filles", () => {
  it("les trajets ne bougent plus, ni avec le gène ni avec la lignée", () => {
    expect(travelMs(player(GENE), HOUR)).toBe(travelMs(player([]), HOUR));
    expect(travelMs(player(LINEAGE), HOUR)).toBe(travelMs(player([]), HOUR));
  });

  it("à la chasse, contre une proie, un prédateur ou un Léviathan, gagnée ou perdue", () => {
    for (const prey of ["h:1", "p:1", "e:1"]) {
      for (const power of [3000, 9000]) {
        eachWay((mutations) => huntLosses(player(mutations), prey, power));
      }
    }
  });

  it("en attaque contre un organisme simulé", () => {
    eachWay((mutations) => {
      const state = sent(player(mutations));
      const raid = { ...flying(state), power: 4000 };
      return raidLost(advance({ ...state, sorties: [raid] }, raid.resolveAt).state);
    });
  });

  it("en défense contre un organisme simulé, tenue ou perdue", () => {
    const seen = new Set<string>();
    for (const hunters of [500, 4000]) {
      eachWay((mutations) => {
        const state = player(mutations, hunters);
        const attacker = visibleRivals(state.worldSeed, state.slot)[0];
        if (attacker === undefined) throw new Error("voisin attendu");
        const event = attackBy(state, attacker, NOW).events[0];
        if (event?.type !== "attackRepelled" && event?.type !== "attackSuffered") {
          throw new Error("combat attendu");
        }
        seen.add(event.type);
        return event.troopsLost;
      });
    }
    expect([...seen]).toEqual(["attackSuffered", "attackRepelled"]);
  });

  it("contre un autre joueur : chacun épargne les siennes, jamais celles des autres", () => {
    const plain = duel([], [], []);
    eachWay((mutations) => duel(mutations, [], []).attackerLost);
    eachWay((mutations) => duel([], mutations, []).defenderLost);
    eachWay((mutations) => duel([], [], mutations).helpersLost);
    expect(duel(LINEAGE, [], []).defenderLost).toBe(plain.defenderLost);
    expect(duel([], LINEAGE, []).helpersLost).toBe(plain.helpersLost);
    expect(duel(LINEAGE, LINEAGE, LINEAGE)).toMatchObject({
      attackerForce: plain.attackerForce,
      defenderForce: plain.defenderForce,
    });
  });

  it("au tournoi, par le pourcentage figé dans l'entrée", () => {
    const entered = (mutations: readonly MutationId[]) =>
      tournamentEntry(apexPlayer({ mutations }))?.lossesPercent ?? 0;
    expect(entered([])).toBeLessThan(0);
    expect(entered(GENE)).toBe(compoundPercent([entered([]), -15]));
    expect(entered(LINEAGE)).toBe(compoundPercent([entered([]), -15, -10]));
  });
});

describe("une partie déjà en cours", () => {
  it("un groupe parti avant la mise à jour garde ses heures et combat avec le nouvel effet", () => {
    const now = sent(player(GENE));
    const raid = flying(now);
    const half = Math.floor(((raid.arrivesAt - NOW) * 80) / 100);
    const early = NOW + half;
    const old: Raid = {
      ...raid,
      power: 4000,
      arrivesAt: early,
      resolveAt: early + BALANCE.hunt.strikeWindowSeconds * 1000,
      returnsAt: early + BALANCE.hunt.strikeWindowSeconds * 1000 + half,
    };
    const text = serializeState({ ...now, sorties: [old] });
    const loaded = deserializeState(text);
    expect(serializeState(loaded)).toBe(text);
    expect(loaded.mutations).toEqual(GENE);
    const fought = advance(loaded, old.resolveAt).state;
    const without = advance({ ...loaded, mutations: [] }, old.resolveAt).state;
    expect(raidLost(without)).toBeGreaterThan(20);
    expect(raidLost(fought)).toBe(less(raidLost(without), 15));
    expect(flying(fought).returnsAt).toBe(old.returnsAt);
    const home = advance(fought, old.returnsAt).state;
    expect(home.sorties).toEqual([]);
    expect(home.troops.hunter).toBe(4000 - raidLost(fought));
  });

  it("un combat déjà joué garde ses pertes", () => {
    const now = sent(player(GENE));
    const raid = flying(now);
    const outcome = { won: true, struck: false, losses: partyOf({ hunter: 1000 }) };
    const loaded = deserializeState(serializeState({ ...now, sorties: [{ ...raid, outcome }] }));
    expect(advance(loaded, raid.returnsAt).state.troops.hunter).toBe(3000);
  });
});

const lossesOf = (id: HeroId): number =>
  heroGifts(id, 0).find(({ stat }) => stat === "losses")?.percent ?? 0;

function strongest(slot: HeroSlot, not: HeroId | null): HeroId {
  const best = HERO_IDS.filter((id) => id !== not)
    .filter((id) => slotAccepts(HEROES.heroes[id].role, slot))
    .filter((id) => lossesOf(id) < 0)
    .sort((a, b) => lossesOf(a) - lossesOf(b))[0];
  if (best === undefined) throw new Error("héros attendu");
  return best;
}

describe("tout réuni", () => {
  const offense = strongest("offense", null);
  const defense = strongest("defense", offense);
  const full: PlayerState = {
    ...player(MUTATION_IDS),
    organelles: {
      ...player([]).organelles,
      ...Object.fromEntries(ORGANELLE_IDS.map((id) => [id, topLevel(id)])),
    },
    drills: { fury: 0, guard: 0, haste: 0, survival: drillMaxLevel() },
    heroes: {
      ...player([]).heroes,
      owned: Object.fromEntries(
        [offense, defense].map((id) => [id, { level: 1, stars: 0, experience: 0 }]),
      ),
      offense,
      defense,
    },
  };

  it("les pertes s'arrêtent au plancher commun : un quart reste toujours perdu", () => {
    expect(HERO_SLOTS).toHaveLength(2);
    expect(modifierPercent(full, "losses")).toBe(BALANCE.modifierFloorPercent);
    const plain = huntLosses(player([]), "p:1", 9000);
    expect(huntLosses(full, "p:1", 9000)).toBe(less(plain, 75));
  });
});
