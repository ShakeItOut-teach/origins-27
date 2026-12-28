import { BALANCE } from "@o27/data";
import type { Order, QuestId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  cellDistance,
  createPlayer,
  partyOf,
  playerCell,
  stampPresence,
  visiblePlaces,
} from "./index";
import type { PlayerState, Quest } from "./index";
import { cellFree } from "./moves";
import { nearestCell } from "./nearest";
import { allyToApproach } from "./quest-approach";

const MINUTE = 60_000;
const START = 1_800_000_000_000;
const DAY = 11;
const MIDNIGHT = START + DAY * DAY_MS;
const BIRTH = MIDNIGHT - 90 * MINUTE;
const CELLS = 6;
const PAUSE_MS = BALANCE.energy.firstRefillPauseSeconds * 1000;
const HOUR_MS = BALANCE.energy.firstRefillSeconds * 1000;

function member(slot: number): PlayerState {
  const base = createPlayer(7, START, BIRTH, { worldSeed: 27, slot });
  const grown = { mitochondrion: 8, ribosome: 8, vacuole: 8, nucleus: 9, plasmid: 3 };
  const organelles = { ...base.organelles, ...grown };
  return advance(
    {
      ...{ ...base, tier: 9, organelles, troops: partyOf({ hunter: 60 }) },
      resources: { sugar: 2e5 * MICRO, bricks: 2e5 * MICRO, proteins: 1e3 * MICRO },
      ...{ shieldUntil: 0, nextRaidAt: BIRTH + 9 * DAY_MS, autoHarvest: true },
    },
    BIRTH,
  ).state;
}

function asked(state: PlayerState, id: QuestId, target: number, more: Partial<Quest> = {}) {
  const quest = { id, target, progress: 0, challenge: false, claimed: false, ...more };
  return { ...state, quests: { day: DAY, items: [quest] } };
}

function ok(state: PlayerState, order: Order): PlayerState {
  const step = applyOrder(state, order, state.now);
  if (!step.ok) throw new Error(step.error);
  return stampPresence(step.state, step.state.now);
}

const progress = (state: PlayerState): number | undefined => state.quests?.items[0]?.progress;

const leftOf = (state: PlayerState): number =>
  (state.firstHour?.leftMs ?? 0) + Math.max(0, state.energyAt - state.now);

function leaving(): { readonly state: PlayerState; readonly order: Order } {
  for (let slot = 1; slot <= 60; slot += 1) {
    const state = member(slot);
    const toward = allyToApproach(state, CELLS);
    if (toward === null) continue;
    const home = playerCell(state);
    const part = (CELLS + 1) / cellDistance(home, toward);
    const aim = {
      x: Math.round(home.x + (toward.x - home.x) * part),
      y: Math.round(home.y + (toward.y - home.y) * part),
    };
    const cell = nearestCell(
      aim,
      3,
      (one) =>
        cellDistance(home, toward) - cellDistance(one, toward) >= CELLS &&
        cellFree(state, one, state.now),
    );
    if (cell === null) continue;
    return {
      state: asked(state, "nearAlly", CELLS, { toward }),
      order: { type: "moveCell", ...cell },
    };
  }
  throw new Error("un allié attendu");
}

function both(state: PlayerState, until: number): PlayerState {
  const leap = advance(state, until).state;
  let steps = state;
  while (steps.now < until) steps = advance(steps, Math.min(until, steps.now + 7_000)).state;
  expect(steps).toEqual(leap);
  return leap;
}

describe("les quêtes du jour pendant une pause de la première heure (ADR 0247 et 0248)", () => {
  it("« avancez vers un allié » finit pendant l'absence, l'heure et l'énergie attendent", () => {
    const { state, order } = leaving();
    const moving = ok(state, order);
    const lands = moving.move?.arrivesAt ?? 0;
    expect(lands).toBeGreaterThan(BIRTH + PAUSE_MS);
    expect(lands).toBeLessThan(MIDNIGHT);
    const before = both(moving, lands - 1);
    expect(progress(before)).toBe(0);
    const [place] = visiblePlaces(27, before.slot);
    if (place === undefined) throw new Error("un lieu attendu");
    const trip: Order = { type: "sendExpedition", place: place.id };
    expect(applyOrder(before, trip, before.now)).toMatchObject({ ok: false, error: "moving" });
    const landed = both(moving, lands);
    expect(progress(landed)).toBe(CELLS);
    expect(leftOf(landed)).toBe(HOUR_MS - PAUSE_MS);
    expect(landed.energy).toBe(BALANCE.energy.max);
    expect(applyOrder(landed, trip, landed.now).ok).toBe(true);
  });

  it("les récoltes automatiques d'une pause comptent pour leur jour, minuit compris", () => {
    const poor = { sugar: 400 * MICRO, bricks: 300 * MICRO, proteins: 0 };
    const base = asked({ ...member(4), resources: poor }, "expeditions", 200);
    const [place] = visiblePlaces(27, 4);
    if (place === undefined) throw new Error("un lieu attendu");
    const sent = ok(base, { type: "sendExpedition", place: place.id });
    const evening = both(sent, MIDNIGHT - 1);
    expect(progress(evening)).toBeGreaterThan(1);
    const morning = both(sent, MIDNIGHT + 30 * MINUTE);
    expect(morning.quests?.day).toBe(DAY + 1);
    expect(leftOf(morning)).toBe(HOUR_MS - PAUSE_MS);
    expect(both(evening, morning.now)).toEqual(morning);
  });
});
