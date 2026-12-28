/**
 * Qui vient attaquer le joueur, et quand (ADR 0073, décision 3) : le tirage suit le caractère
 * de chaque voisin ; l'issue, elle, ne dépend que des forces (règle B-25).
 */
import { BALANCE } from "@o27/data";
import type { RivalCharacter, TroopId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { advanceTurn } from "./advance";
import { attackBy, attackEnvy, resolveIncoming } from "./incoming";
import {
  advance,
  applyOrder,
  createPlayer,
  DAY_MS,
  MICRO,
  partyOf,
  rivalStats,
  visiblePlaces,
  visibleRivals,
} from "./index";
import type { PlayerState, Rival } from "./index";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const T0 = SEASON + DAY_MS + HOUR;

/** Un joueur du palier 5, riche, qui n'est plus un nouveau venu. */
function atTier5(slot: number, troops: Partial<Record<TroopId, number>> = {}): PlayerState {
  const base = createPlayer(7, SEASON, T0, { worldSeed: 27, slot });
  const ready: PlayerState = {
    ...base,
    tier: 4,
    counters: {
      ...base.counters,
      harvests: 10,
      organellesBuilt: 4,
      mutationsChosen: 1,
      mapHarvests: 5,
      huntsWon: 1,
    },
    mutations: ["thrift"],
    organelles: { ...base.organelles, mitochondrion: 1, vacuole: 5, nursery: 3 },
    resources: { sugar: 400 * MICRO, bricks: 200 * MICRO, proteins: 10 * MICRO },
    troops: { ...partyOf(), ...troops },
  };
  const state = advance(ready, T0).state;
  return { ...state, shieldUntil: T0, nextRaidAt: T0 + HOUR };
}

function neighbour(state: PlayerState, character: RivalCharacter): Rival {
  const found = visibleRivals(state.worldSeed, state.slot)[0];
  if (found === undefined) throw new Error("voisin attendu");
  return { ...found, character };
}

/** Une place dont les voisins comptent au moins un pillard et un paisible. */
function mixedSlot(): number {
  for (let slot = 0; slot < 500; slot++) {
    const characters = visibleRivals(27, slot).map((rival) => rival.character);
    if (characters.includes("raider") && characters.includes("peaceful")) return slot;
  }
  throw new Error("aucune place mêlée");
}

describe("l'envie d'attaquer", () => {
  const state = atTier5(4);

  it("un paisible n'attaque presque jamais, un pillard souvent", () => {
    const at = T0 + 2 * HOUR;
    expect(attackEnvy(state, neighbour(state, "raider"), at)).toBeGreaterThanOrEqual(
      30 * attackEnvy(state, neighbour(state, "peaceful"), at),
    );
  });

  it("l'opportuniste a plus envie quand le joueur a sorti un groupe", () => {
    const target = neighbour(state, "opportunist");
    const sent = applyOrder(
      { ...state, troops: { ...partyOf(), hunter: 10 } },
      { type: "sendRaid", rival: target.id, party: { ...partyOf(), hunter: 10 } },
      T0,
    );
    if (!sent.ok) throw new Error(sent.error);
    const rules = BALANCE.rivals.characters.opportunist;
    expect(attackEnvy(sent.state, target, T0)).toBe(
      Math.floor((rules.envy * rules.troopsOutPercent) / 100),
    );
    expect(attackEnvy(state, target, T0)).toBe(rules.envy);
  });

  it("le défensif riposte quand le joueur vient de le piller, puis oublie", () => {
    const target = neighbour(state, "defender");
    const robbed = { ...state, placeReadyAt: { ...state.placeReadyAt, [target.id]: T0 } };
    const rules = BALANCE.rivals.characters.defender;
    expect(attackEnvy(robbed, target, T0 + HOUR)).toBe(
      Math.floor((rules.envy * rules.grudgePercent) / 100),
    );
    const later = T0 + BALANCE.rivals.grudgeHours * HOUR + 1;
    expect(attackEnvy(robbed, target, later)).toBe(rules.envy);
  });

  it("le retour d'une récolte ne fait pas oublier le pillage", () => {
    const target = neighbour(state, "defender");
    const rules = BALANCE.rivals.characters.defender;
    const place = visiblePlaces(state.worldSeed, state.slot)[0];
    if (place === undefined) throw new Error("lieu attendu");
    const robbed: PlayerState = {
      ...state,
      firstHour: null,
      energyAt: T0,
      placeReadyAt: { [target.id]: T0 + 1 },
    };
    const sent = applyOrder(robbed, { type: "sendExpedition", place: place.id }, T0);
    if (!sent.ok) throw new Error(sent.error);
    const turn = advanceTurn(sent.state, T0 + HOUR);
    if (turn === null) throw new Error("retour attendu");
    expect(turn.events[0]?.type).toBe("expeditionReturned");
    expect(attackEnvy(turn.state, target, turn.state.now)).toBe(
      Math.floor((rules.envy * rules.grudgePercent) / 100),
    );
  });

  it("sur des centaines d'attaques, les pillards viennent bien plus souvent que les paisibles", () => {
    const home = atTier5(mixedSlot(), { hunter: 500 });
    const rivals = visibleRivals(home.worldSeed, home.slot);
    const visits = new Map<string, number>();
    for (let index = 0; index < 600; index++) {
      const at = T0 + HOUR + index * 7 * 60_000;
      const event = resolveIncoming({ ...home, now: at }, at).events[0];
      if (event?.type === "attackRepelled" || event?.type === "attackSuffered") {
        visits.set(event.rival, (visits.get(event.rival) ?? 0) + 1);
      }
    }
    const perRival = (character: RivalCharacter): number => {
      const some = rivals.filter((rival) => rival.character === character);
      return some.reduce((sum, rival) => sum + (visits.get(rival.id) ?? 0), 0) / some.length;
    };
    expect(perRival("raider")).toBeGreaterThan(10 * Math.max(1, perRival("peaceful")));
  });
});

describe("l'issue d'une attaque subie (règle B-25)", () => {
  it("à attaquant et forces donnés, même issue et mêmes pertes, quelle que soit la graine", () => {
    for (const troops of [{ hunter: 1 }, { hunter: 400 }]) {
      const state = atTier5(4, troops);
      const attacker = neighbour(state, "raider");
      const at = T0 + 2 * HOUR;
      const outcomes = [3, 1_234, 987_654].map((seed) => {
        const step = attackBy({ ...state, seed }, attacker, at);
        return { events: step.events, troops: step.state.troops, resources: step.state.resources };
      });
      expect(outcomes[1]).toEqual(outcomes[0]);
      expect(outcomes[2]).toEqual(outcomes[0]);
    }
  });

  it("la plus forte des deux forces l'emporte", () => {
    const at = T0 + 2 * HOUR;
    const weak = atTier5(4, { hunter: 1 });
    const attacker = neighbour(weak, "raider");
    const attack = rivalStats(attacker, 2).attack;
    expect(attack).toBeGreaterThan(2);
    expect(attackBy(weak, attacker, at).events[0]?.type).toBe("attackSuffered");
    const strong = atTier5(4, { hunter: attack });
    expect(attackBy(strong, attacker, at).events[0]?.type).toBe("attackRepelled");
  });
});
