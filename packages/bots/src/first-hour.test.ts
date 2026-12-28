import { inFirstHour } from "@o27/core";
import type { OrderResult, PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { simulateHuman } from "./human";
import { HUMAN_TEN_A_DAY } from "./profiles";

vi.setConfig({ testTimeout: 60_000 });

const SEASON_START = 1_800_000_000_000;
const MINUTE = 60_000;
const WAKES = SEASON_START + 7 * 60 * MINUTE;
const HOUR_MS = BALANCE.energy.firstRefillSeconds * 1000;
const PAUSE_MS = BALANCE.energy.firstRefillPauseSeconds * 1000;

const leftOf = (state: PlayerState): number =>
  (state.firstHour?.leftMs ?? 0) + Math.max(0, state.energyAt - state.now);

function firstDay(
  firstVisitMinutes: number,
  order: (result: OrderResult, before: PlayerState) => void,
): void {
  simulateHuman({
    ...HUMAN_TEN_A_DAY,
    ...{ days: 1, firstVisitMinutes, seed: 7, worldSeed: 27, slot: 4 },
    observe: {
      order: (_, result, before) => {
        order(result, before);
      },
    },
  });
}

describe("l'heure de jeu réel des robots (ADR 0246, 0248)", () => {
  it("le robot naît avec elle, ne manque jamais d'énergie tant qu'il en reste, et la perd ensuite", () => {
    const left: number[] = [];
    const refused: string[] = [];
    let last = 0;
    firstDay(60, (result, before) => {
      left.push(leftOf(before));
      if (leftOf(before) === 0) return;
      last = before.now;
      if (!result.ok) refused.push(result.error);
    });
    expect(left[0]).toBe(HOUR_MS);
    expect(last - WAKES).toBeGreaterThan(55 * MINUTE);
    expect(left).toEqual([...left].sort((one, other) => other - one));
    expect(left.at(-1)).toBe(0);
    expect(refused).not.toContain("noEnergy");
  });

  it("de courtes visites : chaque absence coûte deux minutes au plus, et le reste sert plus tard", () => {
    const visits: PlayerState[] = [];
    let before = 0;
    firstDay(HUMAN_TEN_A_DAY.sessionMinutes, (_, state) => {
      if (state.now - before > 20 * MINUTE) visits.push(state);
      before = state.now;
    });
    expect(visits.length).toBeGreaterThanOrEqual(5);
    const [first, second] = visits;
    if (first === undefined || second === undefined) throw new Error("visites attendues");
    expect(leftOf(first)).toBe(HOUR_MS);
    expect(second.now - first.now).toBeGreaterThan(HOUR_MS);
    const cost = HUMAN_TEN_A_DAY.sessionMinutes * MINUTE + PAUSE_MS;
    expect(leftOf(second)).toBeGreaterThanOrEqual(HOUR_MS - cost);
    expect(leftOf(second)).toBeLessThanOrEqual(HOUR_MS - 2 * PAUSE_MS);
    expect(inFirstHour(second)).toBe(true);
  });
});
