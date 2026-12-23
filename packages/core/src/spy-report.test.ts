/**
 * L'espionnage d'un organisme simulé comme rapport du journal (ADR 0146) : ce que la sonde a vu,
 * figé à l'instant ; déjoué, rien de vu ; jamais plus de `SPIES_KEPT` espionnages gardés.
 */
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  createPlayer,
  DAY_MS,
  deserializeState,
  foePower,
  MICRO,
  modifierPercent,
  oceanRivals,
  raidOffer,
  REPORTS_KEPT,
  rivalReceptors,
  serializeState,
  SPIES_KEPT,
  spyPower,
  spyReveal,
} from "./index";
import type { GameEvent, PlayerState, Report } from "./index";
import { trackReports } from "./reports";
import { spyOn } from "./spy";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS + 3_600_000;

/** Un joueur de l'océan, avec ses Récepteurs à ce niveau et des sondes. */
function spy(receptor: number): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: BALANCE.ocean.tier,
    organelles: { ...base.organelles, mitochondrion: 3, vacuole: 6, nursery: 3, receptor },
    resources: { sugar: 5_000 * MICRO, bricks: 5_000 * MICRO, proteins: 500 * MICRO },
    spies: 6,
    spiesAt: NOW,
  };
}

function target(state: PlayerState) {
  const rival = oceanRivals(state).find((found) => !found.human);
  if (rival === undefined) throw new Error("organisme attendu");
  return rival;
}

function spied(state: PlayerState, day = 10): PlayerState {
  const step = spyOn(state, target(state), day);
  if ("error" in step) throw new Error(step.error);
  return trackReports(step.state, step.events);
}

describe("le rapport d'espionnage d'un organisme simulé (ADR 0146)", () => {
  it("garde sa garde exacte quand le niveau la révèle, comme sa fiche", () => {
    const strong = spy(BALANCE.rivals.spy.reveal.power + 2);
    const rival = target(strong);
    expect(rivalReceptors(rival, 10)).toBeLessThanOrEqual(spyPower(strong));
    const report = spied(strong).reports[0];
    expect(report).toMatchObject({ kind: "spy", won: true, who: rival.id, troops: 0, sugar: 0 });
    expect(report?.spy).toEqual({
      level: spyPower(strong),
      defense: foePower(strong, raidOffer(strong, rival, strong.now).guard),
    });
  });

  it("avec un bonus d'attaque, la garde vue est celle que le joueur rencontre, comme sa fiche", () => {
    const base = spy(BALANCE.rivals.spy.reveal.power + 2);
    const strong: PlayerState = {
      ...base,
      heroes: {
        ...base.heroes,
        owned: { "heros-helicoprion": { level: 10, stars: 2, experience: 0 } },
        offense: "heros-helicoprion",
      },
    };
    expect(modifierPercent(strong, "attack")).toBeGreaterThan(0);
    const guard = raidOffer(strong, target(strong), strong.now).guard;
    const defense = spied(strong).reports[0]?.spy?.defense;
    // La garde que le moteur fige au départ d'une attaque (apply.ts), pas la garde brute.
    expect(defense).toBe(foePower(strong, guard));
    expect(defense).toBeLessThan(guard);
  });

  it("sous le niveau qui révèle la garde, le niveau seul", () => {
    const weak = spy(1);
    expect(spyReveal(spyPower(weak)).power).toBe(false);
    // Au premier jour, ses Récepteurs ne déjouent pas encore l'espion.
    const report = spied(weak, 0).reports[0];
    expect(report?.spy).toEqual({ level: spyPower(weak) });
  });

  it("déjoué : un rapport perdu, sans rien de vu", () => {
    const weak = spy(1);
    const rival = { ...target(weak), temper: 400 };
    const day = 27;
    expect(rivalReceptors(rival, day)).toBeGreaterThan(spyPower(weak));
    const step = spyOn(weak, rival, day);
    if ("error" in step) throw new Error(step.error);
    const report = trackReports(step.state, step.events).reports[0];
    expect(report).toMatchObject({ kind: "spy", won: false, who: rival.id });
    expect(report?.spy).toBeUndefined();
  });

  it("se relit à l'identique ; une forme abîmée est refusée (B-20)", () => {
    const state = spied(spy(BALANCE.rivals.spy.reveal.power + 2));
    expect(deserializeState(serializeState(state)).reports).toEqual(state.reports);
    const raw = JSON.parse(serializeState(state)) as { reports: Record<string, unknown>[] };
    const broken = (patch: Record<string, unknown>): (() => unknown) => {
      const copy = JSON.parse(JSON.stringify(raw)) as typeof raw;
      copy.reports[0] = { ...copy.reports[0], ...patch };
      return () => deserializeState(JSON.stringify(copy));
    };
    expect(broken({ spy: { level: -1 } })).toThrow(TypeError);
    expect(broken({ spy: { level: 3, defense: "12" } })).toThrow(TypeError);
    expect(broken({ spy: { level: 3, loot: { sugar: 1 } } })).toThrow(TypeError);
    expect(broken({ spy: { level: 3, troops: { dragon: 1 } } })).toThrow(TypeError);
    // Un espionnage réussi dit ce qu'il a vu ; un espionnage déjoué ou un combat, jamais.
    expect(broken({ spy: undefined })).toThrow(TypeError);
    expect(broken({ won: false })).toThrow(TypeError);
    expect(broken({ kind: "raid" })).toThrow(TypeError);
  });

  it(`jamais plus de ${String(SPIES_KEPT)} espionnages : ils ne chassent pas les combats`, () => {
    const fight: Report = {
      at: NOW - 1,
      kind: "defense",
      won: true,
      who: "o:3",
      sugar: 0,
      bricks: 0,
      proteins: 0,
      lost: 0,
      troops: 0,
    };
    const base: PlayerState = { ...spy(3), reports: [fight] };
    const events: GameEvent[] = Array.from({ length: REPORTS_KEPT + 5 }, (_, index) => ({
      type: "rivalSpyFailed",
      at: NOW + index,
      rival: "o:3",
    }));
    const kept = trackReports(base, events).reports;
    expect(kept.filter((report) => report.kind === "spy")).toHaveLength(SPIES_KEPT);
    expect(kept.at(-1)).toEqual(fight);
    // Les plus récents restent.
    expect(kept[0]?.at).toBe(NOW + REPORTS_KEPT + 4);
  });
});
