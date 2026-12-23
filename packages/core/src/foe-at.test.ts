// La case de l'autre camp, figée dans le rapport au moment du combat (ADR 0063).
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  advance,
  applyOrder,
  capacity,
  createPlayer,
  deserializeState,
  oceanRivals,
  partyOf,
  serializeState,
} from "./index";
import type { GameEvent, PlayerState } from "./index";
import { firstSortie } from "./sorties";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS + 12 * HOUR;

/** Un joueur de l'océan, riche, avec des chasseuses ; une attaque d'un voisin dans une heure. */
function inTheOcean(hunters: number, seed = 7): PlayerState {
  const born = createPlayer(seed, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const ready: PlayerState = {
    ...born,
    tier: BALANCE.ocean.tier,
    energy: BALANCE.energy.max,
    organelles: { ...born.organelles, receptor: 5, vacuole: born.organelles.vacuole + 30 },
    spies: 5,
    troops: partyOf({ hunter: hunters }),
    shieldUntil: 0,
    nextRaidAt: NOW + HOUR,
  };
  const half = (id: "sugar" | "bricks" | "proteins"): number => Math.floor(capacity(ready, id) / 2);
  return advance(
    {
      ...ready,
      resources: { sugar: half("sugar"), bricks: half("bricks"), proteins: half("proteins") },
    },
    NOW,
  ).state;
}

const fights = (events: readonly GameEvent[]) =>
  events.filter((event) => event.type === "attackRepelled" || event.type === "attackSuffered");

describe("la case de l'autre camp dans le rapport", () => {
  it("attaqué par un organisme de l'océan : le rapport dit où il était", () => {
    const state = inTheOcean(0);
    const step = advance(state, NOW + HOUR);
    const [fight] = fights(step.events);
    if (fight === undefined) throw new Error("attaque attendue");
    const attacker = oceanRivals(state).find((rival) => rival.id === fight.rival);
    if (attacker === undefined) throw new Error("attaquant attendu");
    expect(fight.battle.foeAt).toEqual({ x: attacker.x, y: attacker.y });
    const report = step.state.reports.find((entry) => entry.kind === "defense");
    expect(report?.battle?.foeAt).toEqual({ x: attacker.x, y: attacker.y });
  });

  it("dans la goutte, avant l'océan, il n'y a pas de carte : pas de case", () => {
    // Le deuxième jour : l'océan ne s'ouvre pas pendant l'annonce de l'attaque (ADR 0105).
    const state = {
      ...inTheOcean(0),
      tier: BALANCE.ocean.tier - 1,
      seasonStart: NOW - DAY_MS - 12 * HOUR,
    };
    const [fight] = fights(advance(state, NOW + HOUR).events);
    if (fight === undefined) throw new Error("attaque attendue");
    expect(fight.rival.startsWith("o:")).toBe(false);
    expect(fight.battle).not.toHaveProperty("foeAt");
  });

  it("une attaque contre un organisme de l'océan : le rapport dit où était la cible", () => {
    const state = { ...inTheOcean(40), nextRaidAt: NOW + 20 * DAY_MS };
    // Le premier voisin qu'on peut attaquer : pas un allié de la même bannière.
    const tries = oceanRivals(state).map((rival) => ({
      rival,
      result: applyOrder(
        state,
        { type: "sendRaid", rival: rival.id, party: partyOf({ hunter: 40 }) },
        NOW,
      ),
    }));
    const found = tries.find((entry) => entry.result.ok);
    if (found === undefined || !found.result.ok) throw new Error("cible attendue");
    const { rival: target, result: sent } = found;
    const returnsAt = firstSortie(sent.state, "raid")?.returnsAt ?? 0;
    const back = advance(sent.state, returnsAt + 1000).state;
    const report = back.reports.find((entry) => entry.kind === "raid");
    expect(report?.battle?.foeAt).toEqual({ x: target.x, y: target.y });
  });

  it("la case se garde et se relit ; un rapport d'avant reste sans case", () => {
    const step = advance(inTheOcean(0), NOW + HOUR);
    const saved = serializeState(step.state);
    const read = deserializeState(saved);
    expect(read.reports).toEqual(step.state.reports);
    expect(read.reports[0]?.battle?.foeAt).toBeDefined();

    // Une sauvegarde d'avant : le même rapport, sans la case.
    const raw = JSON.parse(saved) as { reports: { battle?: Record<string, unknown> }[] };
    for (const report of raw.reports) delete report.battle?.foeAt;
    const old = deserializeState(JSON.stringify(raw));
    expect(old.reports[0]?.battle).toBeDefined();
    expect(old.reports[0]?.battle).not.toHaveProperty("foeAt");
  });

  it("une case abîmée dans la sauvegarde est refusée", () => {
    const saved = serializeState(advance(inTheOcean(0), NOW + HOUR).state);
    for (const foeAt of [{ x: 1.5, y: 2 }, { x: "1", y: 2 }, { x: 99_999, y: 0 }, 7]) {
      const raw = JSON.parse(saved) as { reports: { battle?: Record<string, unknown> }[] };
      const first = raw.reports[0]?.battle;
      if (first === undefined) throw new Error("combat attendu");
      first.foeAt = foeAt;
      expect(() => deserializeState(JSON.stringify(raw))).toThrow(/détail du combat/);
    }
  });
});
