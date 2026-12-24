import { HEROES } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { trackFights } from "./amber";
import { withExperience } from "./hero-growth";
import {
  createPlayer,
  experienceNeeded,
  experienceOf,
  serializeState,
  deserializeState,
} from "./index";
import { heroProgress } from "./hero-page";
import type { Battle, BattleSide, GameEvent, OwnedHero, PlayerState } from "./index";
import { trackReports } from "./reports";

const T0 = 1_800_000_000_000;
const HOUR = 3_600_000;
const NEW: OwnedHero = { level: 1, stars: 0, experience: 0 };
const TOP: OwnedHero = { level: HEROES.maxLevel, stars: 0, experience: 0 };

function side(total: number, lost: number): BattleSide {
  return {
    troops: [{ troop: "hunter", count: total, each: 1, strong: false, lost }],
    lines: [],
    total,
    lossPercent: 0,
  };
}

function duel(size: number): GameEvent & { readonly type: "raidReturned" } {
  const battle: Battle = {
    mine: "attacker",
    attacker: side(size, 0),
    defender: side(size, size / 5),
    attackerWon: true,
    kind: null,
  };
  return {
    type: "raidReturned",
    at: T0,
    rival: "o:3",
    won: true,
    gained: { sugar: 0, bricks: 0, proteins: 0 },
    lost: 0,
    losses: 0,
    boosts: 0,
    cancelled: false,
    versus: true,
    leader: "heros-limule",
    battle,
  };
}

function leviathan(
  size: number,
  at: number,
  prey = "e:2",
): GameEvent & { readonly type: "huntReturned" } {
  const { battle, leader } = duel(size);
  return {
    type: "huntReturned",
    at,
    prey,
    won: true,
    gained: 0,
    lost: 0,
    losses: 0,
    cancelled: false,
    ...(battle === undefined ? {} : { battle }),
    ...(leader === undefined ? {} : { leader }),
  };
}

function player(owned: OwnedHero | undefined, tier = 6): PlayerState {
  const state = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  const heroes = {
    ...state.heroes,
    owned: owned === undefined ? {} : { "heros-limule": owned },
  };
  return { ...state, tier, heroes };
}

describe("la courbe des niveaux (ADR 0173)", () => {
  it("chaque niveau demande plus que le précédent ; rien au plus haut", () => {
    const { firstLevel, perLevel } = HEROES.experience;
    expect(experienceNeeded(1)).toBe(firstLevel);
    expect(experienceNeeded(2)).toBe(firstLevel + perLevel);
    expect(experienceNeeded(HEROES.maxLevel - 1)).not.toBeNull();
    expect(experienceNeeded(HEROES.maxLevel)).toBeNull();
  });

  it("le surplus passe au niveau suivant, même par-dessus plusieurs niveaux", () => {
    const first = experienceNeeded(1) ?? 0;
    const second = experienceNeeded(2) ?? 0;
    expect(withExperience(NEW, first - 1)).toEqual({ ...NEW, experience: first - 1 });
    expect(withExperience(NEW, first)).toEqual({ ...NEW, level: 2 });
    expect(withExperience(NEW, first + second + 7)).toEqual({ ...NEW, level: 3, experience: 7 });
  });

  it("jamais au-delà du plus haut niveau, et recevoir en une fois ou en plusieurs revient au même", () => {
    expect(withExperience(NEW, 10 ** 9)).toEqual(TOP);
    const gain = fc.integer({ min: 0, max: 60_000 });
    fc.assert(
      fc.property(gain, gain, (one, two) => {
        expect(withExperience(withExperience(NEW, one), two)).toEqual(
          withExperience(NEW, one + two),
        );
      }),
    );
  });

  it("l'écran lit le niveau, l'expérience et ce qu'il faut pour le suivant", () => {
    expect(heroProgress({ level: 3, stars: 1, experience: 12 })).toEqual({
      level: 3,
      maxLevel: HEROES.maxLevel,
      experience: 12,
      needed: experienceNeeded(3),
    });
    expect(heroProgress(TOP).needed).toBeNull();
  });
});

describe("un héros monte seul, en combattant (ADR 0173)", () => {
  it("le combat lui donne son expérience, et le dit dans l'événement et dans le rapport", () => {
    const event = duel(1000);
    const experience = experienceOf(event)?.experience ?? 0;
    expect(experience).toBeGreaterThan(0);
    const step = trackFights(player(NEW), [event]);
    const trained = { hero: "heros-limule", experience, level: 1, from: 1 } as const;
    expect(step.state.heroes.owned["heros-limule"]).toEqual({ ...NEW, experience });
    expect(step.events).toEqual([{ ...event, trained }]);
    const told = trackReports(step.state, step.events);
    expect(told.reports[0]?.trained).toEqual(trained);
    expect(deserializeState(serializeState(told)).reports[0]?.trained).toEqual(trained);
  });

  it("un niveau atteint se dit dans le combat lui-même, avec le niveau d'avant", () => {
    const close = { ...NEW, experience: (experienceNeeded(1) ?? 0) - 1 };
    const step = trackFights(player(close), [duel(1000)]);
    expect(step.state.heroes.owned["heros-limule"]?.level).toBe(2);
    expect(step.events).toHaveLength(1);
    expect(step.events[0]).toMatchObject({ trained: { from: 1, level: 2 } });
  });

  it("deux combats de suite s'additionnent", () => {
    const event = duel(1000);
    const experience = experienceOf(event)?.experience ?? 0;
    const step = trackFights(player(NEW), [event, event]);
    expect(step.state.heroes.owned["heros-limule"]?.experience).toBe(2 * experience);
  });

  it("le premier Léviathan vaincu du jour apprend ×2, le second rien, le lendemain ×2 de nouveau", () => {
    const beaten = (hours: number): GameEvent => leviathan(1000, T0 + hours * HOUR);
    const twice = 2 * (experienceOf(leviathan(1000, T0, "h:1:1"))?.experience ?? 0);
    expect(twice).toBeGreaterThan(0);
    const first = trackFights(player(NEW), [beaten(1)]);
    expect(first.events[0]).toMatchObject({ trained: { experience: twice } });
    for (const state of [first.state, deserializeState(serializeState(first.state))]) {
      const second = trackFights(state, [beaten(23)]);
      expect(second.state.heroes).toEqual(first.state.heroes);
      expect(second.events).toEqual([beaten(23)]);
      const morrow = trackFights(state, [beaten(24)]);
      expect(morrow.events[0]).toMatchObject({ trained: { experience: twice } });
    }
  });

  it("un Léviathan qui n'a rien appris à personne laisse la leçon du jour au suivant", () => {
    const beaten = leviathan(1000, T0);
    const lost = { ...beaten, won: false };
    const { leader, ...alone } = beaten;
    expect(leader).toBe("heros-limule");
    const step = trackFights(player(NEW), [lost, alone, beaten, beaten]);
    expect(step.events.map((event) => "trained" in event)).toEqual([false, false, true, false]);
  });

  it("une frappe repoussée et une chasse gagnée se partagent la même leçon du jour", () => {
    const { battle } = duel(1000);
    if (battle === undefined) throw new Error("combat attendu");
    const guard: BattleSide = {
      ...battle.attacker,
      hero: { hero: "heros-limule", level: 1, stars: 0, percent: 1 },
    };
    const held: Battle = {
      ...battle,
      mine: "defender",
      attacker: battle.defender,
      defender: guard,
    };
    const repelled = { type: "leviathanRepelled", at: T0, event: "e:2", battle: held } as const;
    const beaten = leviathan(1000, T0 + HOUR);
    const taught = (events: readonly GameEvent[]): boolean[] =>
      trackFights(player(NEW), events).events.map((event) => "trained" in event);
    expect(taught([repelled, beaten])).toEqual([true, false]);
    expect(taught([beaten, { ...repelled, at: T0 + 2 * HOUR }])).toEqual([true, false]);
  });

  it("rien avant le palier des troupes, au plus haut niveau, ou pour un héros qu'on n'a pas", () => {
    const event = duel(1000);
    for (const state of [player(NEW, HEROES.growTier - 1), player(TOP), player(undefined)]) {
      const step = trackFights(state, [event]);
      expect(step.state.heroes.owned).toEqual(state.heroes.owned);
      expect(step.events).toEqual([event]);
    }
  });
});
