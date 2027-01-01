import { BALANCE } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { advanceTurn } from "./advance";
import { attackEnvy } from "./incoming";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  deserializeState,
  partyOf,
  reachableRivals,
  restingMs,
  serializeState,
  stampPresence,
  visiblePlaces,
} from "./index";
import type { GameEvent, PlayerState, Rival } from "./index";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const RULES = BALANCE.rivals;
const GRUDGE = RULES.grudgeHours * HOUR;
const DROP = { day: 2, slot: 4, mark: "r:" };
const OCEAN = { day: 6, slot: 4, mark: "o:" };

interface Home {
  readonly day: number;
  readonly slot: number;
  readonly hunters?: number;
}

function player({ day, slot, hunters = 5000 }: Home): PlayerState {
  const now = SEASON + (day - 1) * DAY_MS + HOUR;
  const base = createPlayer(slot + 1, SEASON, now, { worldSeed: slot + 1, slot });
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
    firstRaidDone: true,
    mutations: ["thrift"],
    organelles: { ...base.organelles, mitochondrion: 3, nucleus: 6, vacuole: 14, nursery: 2 },
    resources: { sugar: 1000 * MICRO, bricks: 1000 * MICRO, proteins: 0 },
    troops: partyOf({ hunter: hunters }),
  };
  const state = advance(ready, now).state;
  return { ...state, shieldUntil: 0, nextRaidAt: now + 7 * DAY_MS };
}

function avenger(state: PlayerState): Rival | undefined {
  return reachableRivals(state)
    .filter((rival) => !rival.human)
    .slice(0, RULES.count)
    .find((rival) => ["defender", "opportunist"].includes(rival.character));
}

function known(rival: Rival | undefined): Rival {
  if (rival === undefined) throw new Error("un voisin qui se venge est attendu");
  return rival;
}

function send(state: PlayerState, rival: Rival, hunters: number): PlayerState {
  const party = partyOf({ hunter: hunters });
  const sent = applyOrder(state, { type: "sendRaid", rival: rival.id, party }, state.now);
  if (!sent.ok) throw new Error(sent.error);
  return sent.state;
}

function robbed(home: Home): { state: PlayerState; target: Rival; reopens: number } {
  const start = player(home);
  const target = known(avenger(start));
  let state = send(start, target, 4000);
  while (state.sorties.length > 0) {
    const turn = advanceTurn(state, start.now + DAY_MS);
    if (turn === null) throw new Error("le groupe devait rentrer");
    state = turn.state;
  }
  const reopens = state.placeReadyAt[target.id];
  if (reopens === undefined) throw new Error("le pillage devait réussir");
  return { state, target, reopens };
}

function grudges(state: PlayerState, target: Rival): boolean {
  const { envy, grudgePercent } = RULES.characters[target.character];
  const found = attackEnvy({ ...state, sorties: [] }, target, state.now);
  if (found !== envy) expect(found).toBe(Math.floor((envy * grudgePercent) / 100));
  return found !== envy;
}

function attackersIn(events: readonly GameEvent[]): readonly string[] {
  return events.flatMap((event) =>
    event.type === "attackSuffered" || event.type === "attackRepelled" ? [event.rival] : [],
  );
}

describe.each([
  ["dans la goutte", DROP],
  ["dans l'océan", OCEAN],
])("la rancune d'un rival pillé, %s", (_, home) => {
  it("tient quand le joueur revient, puis reste là", () => {
    const { state, target, reopens } = robbed(home);
    let current = state;
    for (let at = reopens; at < reopens + 6 * HOUR; at += HOUR / 2) {
      current = advance(current, at).state;
      expect(grudges(current, target)).toBe(true);
    }
  });

  it("tient quand le joueur donne un ordre", () => {
    const { state, target, reopens } = robbed(home);
    const sent = applyOrder(state, { type: "setAutoHarvest", on: true }, reopens + HOUR);
    if (!sent.ok) throw new Error(sent.error);
    expect(grudges(sent.state, target)).toBe(true);
  });

  it("passe minuit", () => {
    const { state, target, reopens } = robbed(home);
    const midnight = SEASON + home.day * DAY_MS;
    expect(target.id.startsWith(home.mark)).toBe(true);
    expect(state.quests).not.toBeNull();
    expect(reopens).toBeLessThan(midnight);
    let current = state;
    for (let turn = advanceTurn(current, midnight); turn; turn = advanceTurn(current, midnight)) {
      current = turn.state;
    }
    expect(current.now).toBe(midnight);
    expect(grudges(current, target)).toBe(true);
  });

  it("finit à l'heure, et ne laisse rien dans la sauvegarde", () => {
    const { state, target, reopens } = robbed(home);
    const last = advance(state, reopens + GRUDGE - 1).state;
    expect(grudges(last, target)).toBe(true);
    const after = advance(last, reopens + GRUDGE).state;
    expect(grudges(after, target)).toBe(false);
    expect(after.placeReadyAt).not.toHaveProperty([target.id]);
  });

  it("n'empêche pas d'y retourner : la place est rouverte, sans repos à attendre", () => {
    const { state, target, reopens } = robbed(home);
    expect(restingMs(advance(state, reopens - 1).state, target.id)).toBe(1);
    const open = advance(state, reopens + HOUR).state;
    expect(grudges(open, target)).toBe(true);
    expect(restingMs(open, target.id)).toBe(0);
    expect(send(open, target, 1).sorties).toHaveLength(1);
  });

  it("se relit dans la sauvegarde", () => {
    const { state, target, reopens } = robbed(home);
    const open = advance(state, reopens + HOUR).state;
    const read = deserializeState(serializeState(open));
    expect(read).toEqual(open);
    expect(grudges(read, target)).toBe(true);
  });
});

function gathering(state: PlayerState): PlayerState {
  for (const { id } of visiblePlaces(state.worldSeed, state.slot)) {
    const trip = applyOrder(state, { type: "sendExpedition", place: id }, state.now);
    if (trip.ok) return stampPresence(trip.state, state.now);
  }
  throw new Error("un lieu attendu");
}

function busy(home: Home): PlayerState {
  const start = player(home);
  return gathering({ ...start, autoHarvest: true });
}

describe.each([
  ["dans la goutte", DROP],
  ["dans l'océan", OCEAN],
])("un pillage rentré pendant une pause de la première heure (ADR 0248), %s", (_, home) => {
  it("la rancune dure son repos et ses 24 heures, avec des récoltes automatiques et des visites", () => {
    const start = busy(home);
    const target = known(avenger(start));
    const sent = send(start, target, 4000);
    const back = sent.sorties.find((sortie) => sortie.type === "raid")?.returnsAt ?? 0;
    const paused = advance(sent, back).state;
    expect(paused.energyAt).toBeLessThanOrEqual(back);
    expect(paused.firstHour?.leftMs).toBeGreaterThan(0);
    const reopens = back + RULES.raid.restHours * HOUR;
    const ends = reopens + GRUDGE;
    expect(ends).toBeGreaterThan(paused.firstHour?.endsBy ?? 0);
    let returned = 0;
    let sentByHand = 0;
    const live = (step: number): PlayerState => {
      let state = sent;
      let visit = back + 5 * HOUR;
      while (state.now < ends - 1) {
        const turn = advance(state, Math.min(ends - 1, state.now + step, visit));
        returned += turn.events.filter(
          (event) => event.type === "expeditionReturned" && event.at > reopens,
        ).length;
        state = turn.state;
        if (state.now > back) expect(grudges(state, target)).toBe(true);
        if (state.now < visit) continue;
        state = gathering({ ...state, resources: start.resources });
        sentByHand += 1;
        visit += 5 * HOUR;
      }
      return state;
    };
    const leap = live(30 * HOUR);
    expect(returned).toBeGreaterThan(sentByHand);
    expect(live(HOUR / 4)).toEqual(leap);
    expect(leap.firstHour).toBeNull();
    const after = advance(leap, ends).state;
    expect(grudges(after, target)).toBe(false);
    expect(after.placeReadyAt).not.toHaveProperty([target.id]);
  });
});

describe("ce que la rancune ne change pas", () => {
  it("un pillage raté n'en laisse aucune", () => {
    const start = player(DROP);
    const target = known(avenger(start));
    const back = advance(send(start, target, 1), start.now + 6 * HOUR);
    expect(back.events).toContainEqual(expect.objectContaining({ won: false, rival: target.id }));
    expect(grudges(back.state, target)).toBe(false);
  });

  it("un lieu qui n'est pas un rival s'oublie dès qu'il est prêt", () => {
    const state = player(DROP);
    const ids = ["3:4", "h:3:4", "d:0:1:5", "v:0:1:5:2", "p:0:1:5", "e:0:1:5"];
    const placeReadyAt = Object.fromEntries(ids.map((id) => [id, state.now + HOUR]));
    const waiting = advance({ ...state, placeReadyAt }, state.now + HOUR - 1).state;
    expect(waiting.placeReadyAt).toEqual(placeReadyAt);
    expect(advance(waiting, state.now + HOUR).state.placeReadyAt).toEqual({});
  });
});

describe("avec un rival pillé, d'un bond ou par petits pas", () => {
  it("le même attaquant vient, et la partie est la même", () => {
    let revenges = 0;
    fc.assert(
      fc.property(
        fc.record({
          day: fc.constantFrom(2, 6, 15),
          slot: fc.integer({ min: 0, max: 480 }),
          hunters: fc.constantFrom(20, 60, 400),
        }),
        fc.integer({ min: 1, max: 24 * 60 }),
        fc.integer({ min: 2, max: 40 }),
        (home, raidMinutes, cut) => {
          const start = player(home);
          const target = avenger(start);
          if (target === undefined) return;
          const left: PlayerState = {
            ...start,
            placeReadyAt: { [target.id]: start.now + 1 },
            nextRaidAt: start.now + HOUR + raidMinutes * 60_000,
          };
          const end = start.now + 26 * HOUR;
          const leap = advance(left, end);
          let steps = left;
          const events: GameEvent[] = [];
          for (let step = 1; step <= cut; step += 1) {
            const next = advance(steps, start.now + Math.floor(((end - start.now) * step) / cut));
            steps = next.state;
            events.push(...next.events);
          }
          revenges += attackersIn(leap.events).filter((id) => id === target.id).length;
          expect(attackersIn(events)).toEqual(attackersIn(leap.events));
          expect(steps).toEqual(leap.state);
        },
      ),
      { seed: 249, numRuns: 120 },
    );
    expect(revenges).toBeGreaterThan(20);
  });
});
