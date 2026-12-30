import {
  DAY_MS,
  advance,
  applyOrder,
  createPlayer,
  leviathanThreat,
  newHeroes,
  partyOf,
  partySize,
  visibleEvents,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, FIGHT_ESSENCES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { simulateHuman } from "./human";
import { leviathanHunt, leviathanOfTheDay } from "./leviathan";
import { HUMAN_TEN_A_DAY } from "./profiles";

const SEASON = 1_800_000_000_000;
const HOUR_MS = 3_600_000;
const NOW = SEASON + 9 * DAY_MS + HOUR_MS;
const DAY = 10;

function hunter(hunters: number, patch: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const ready = {
    ...{ ...base, tier: BALANCE.events.tier, energy: BALANCE.energy.max, energyAt: NOW },
    resources: { sugar: 400_000_000, bricks: 200_000_000, proteins: 10_000_000 },
    troops: partyOf({ hunter: hunters }),
    ...patch,
  };
  return advance(ready, NOW).state;
}

const paidOn = (day: number) => ({
  heroes: {
    ...newHeroes(),
    essences: {
      ...{ followed: null, waiting: 0, day, paid: { leviathan: 1 } },
      ...{ attackers: {}, repelled: [], formed: [] },
    },
  },
});

describe("le Léviathan du jour (T1-32)", () => {
  const parties: number[] = [];
  simulateHuman({
    ...{ ...HUMAN_TEN_A_DAY, days: 10, seed: 7, worldSeed: 27, slot: 4, dailyLeviathan: true },
    observe: {
      order: (order, result, before) => {
        if (order.type !== "huntLeviathan" || !result.ok) return;
        if (leviathanThreat(before)?.event.id === order.event) return;
        parties.push(partySize(order.party) / partySize(before.troops));
      },
    },
  });

  it("il le chasse même loin de sa cellule, avec juste assez de troupes, et il est payé", () => {
    const state = hunter(5_000);
    expect(leviathanThreat(state)).toBeNull();
    const lair = leviathanOfTheDay(state, NOW);
    if (lair === null) throw new Error("Léviathan attendu");
    expect(partySize(lair.party)).toBeLessThan(state.troops.hunter / 2);
    const order = { type: "huntLeviathan", event: lair.id, party: lair.party } as const;
    const step = applyOrder(state, order, NOW);
    if (!step.ok) throw new Error(step.error);
    expect(leviathanOfTheDay(step.state, NOW)).toBeNull();
    const back = advance(step.state, step.state.sorties[0]?.returnsAt ?? 0);
    const told = back.events.find((event) => event.type === "huntReturned");
    const { essences } = FIGHT_ESSENCES.gains.leviathan;
    expect(told).toMatchObject({ won: true, essences: { gains: { leviathan: essences } } });
  });

  it("sans l'option, il ne va que vers celui qui le menace, avec toutes ses troupes, comme en ligne", () => {
    const state = hunter(5_000);
    expect(leviathanHunt(state, NOW)).toBeNull();
    const lair = leviathanOfTheDay(state, NOW);
    const order = { type: "huntLeviathan", event: lair?.id, party: lair?.party };
    expect(leviathanHunt(state, NOW, true)).toEqual(order);
    const [event] = visibleEvents(state).filter(({ kind }) => kind === "leviathan");
    if (event === undefined) throw new Error("Léviathan attendu");
    const near = { ...state, place: { x: event.x, y: event.y } };
    expect(leviathanThreat(near)?.event.id).toBe(event.id);
    const defence = { type: "huntLeviathan", event: event.id, party: near.troops };
    expect(leviathanHunt(near, NOW)).toEqual(defence);
    expect(leviathanHunt(near, NOW, true)).toEqual(defence);
  });

  it("jamais sans la force, l'énergie ou les essences ouvertes, ni deux fois payé le même jour", () => {
    expect(leviathanOfTheDay(hunter(20), NOW)).toBeNull();
    const tired = { ...hunter(5_000), energy: BALANCE.events.leviathan.energy - 1 };
    expect(leviathanOfTheDay(tired, NOW)).toBeNull();
    expect(leviathanOfTheDay({ ...hunter(5_000), tier: 7 }, NOW)).toBeNull();
    expect(leviathanOfTheDay(hunter(5_000, paidOn(DAY)), NOW)).toBeNull();
    expect(leviathanOfTheDay(hunter(5_000, paidOn(DAY - 1)), NOW)).not.toBeNull();
  });

  it("avec l'option, il en chasse d'autres que ceux qui le menacent, sans y envoyer toute son armée", () => {
    expect(parties.length).toBeGreaterThan(0);
    expect(Math.max(...parties)).toBeLessThan(0.5);
  });
});
