import { createPlayer, DAY_MS, oceanRivals, playerCell } from "@o27/core";
import { describe, expect, it } from "vitest";
import { crowd, CROWD_PX, oceanBeings } from "./cutCrowd";
import type { Being } from "./cutCrowd";
import { planeFrame } from "./cutLayout";
import { cutScene } from "./cutScene";
import { openDeposits, zonePredators } from "./cutTargets";
import { SHOW_ALL, toggleLayer } from "./mapFilter";

/** Tout l'océan, de loin (ADR 0143, « tout l'océan dezoomé ») : aucun être retiré, aucun collé. */
const SEASON = 1_800_000_000_000;
const state = {
  ...createPlayer(7, SEASON, SEASON + 5 * DAY_MS, { worldSeed: 27, slot: 4 }),
  tier: 12,
};
const show = { prey: true, world: true, predators: true };
const scene = cutScene(state, show);
const frame = planeFrame(playerCell(state), state.zone, true);

describe("tous les êtres de l'océan", () => {
  it("rivaux, gisements, prédateurs, et les lieux et proies de la goutte : aucun ne manque", () => {
    const beings = oceanBeings(state, show, SHOW_ALL, frame, scene.placed);
    const loose = scene.placed.filter((p) => p.target.kind === "place" || p.target.kind === "prey");
    const expected =
      oceanRivals(state).length +
      openDeposits(state).length +
      zonePredators(state).length +
      loose.length;
    expect(beings).toHaveLength(expected);
    // Bien plus que la vue de près, qui en garde quelques-uns.
    expect(beings.length).toBeGreaterThan(scene.placed.length * 10);
  });

  it("les calques enlèvent ce qu'ils cachent, et rien d'autre", () => {
    const all = oceanBeings(state, show, SHOW_ALL, frame, scene.placed);
    const noRivals = oceanBeings(state, show, toggleLayer(SHOW_ALL, "rivals"), frame, []);
    expect(noRivals.length).toBeLessThan(all.length);
    expect(noRivals.some((being) => being.side === "pvp")).toBe(false);
  });

  it("avant l'océan, seulement la goutte", () => {
    const drop = { prey: true, world: false, predators: false };
    const dropScene = cutScene(state, drop);
    const beings = oceanBeings(state, drop, SHOW_ALL, frame, dropScene.placed);
    expect(beings).toHaveLength(dropScene.placed.length);
  });
});

describe("regroupés quand ils sont trop serrés", () => {
  const at = (u: number, r: number) => ({ u, r });
  const being = (id: string, u: number, side: Being["side"] = "pve"): Being => ({
    id,
    side,
    at: at(u, 10),
  });

  it("deux êtres plus près que l'écart se regroupent ; le compte dit combien ils sont", () => {
    const points = crowd([being("a", 0), being("b", 0.5), being("c", 10)], 20);
    expect(points.map((point) => point.count)).toEqual([2, 1]);
    expect(points[0]?.side).toBe("pve");
  });

  it("de camps différents, la pastille ne prend aucune couleur de camp", () => {
    const points = crowd([being("a", 0), being("b", 0.2, "pvp")], 20);
    expect(points).toHaveLength(1);
    expect(points[0]?.side).toBeNull();
  });

  it("dans l'océan entier, à tous les zooms de loin : aucun retiré, aucun point n'en touche un autre", () => {
    const beings = oceanBeings(state, show, SHOW_ALL, frame, scene.placed);
    for (const k of [3, 6, 11]) {
      const points = crowd(beings, k);
      expect(points.reduce((sum, point) => sum + point.count, 0)).toBe(beings.length);
      for (let i = 0; i < points.length; i += 1) {
        for (let j = i + 1; j < points.length; j += 1) {
          const a = points[i]?.at ?? at(0, 0);
          const b = points[j]?.at ?? at(0, 0);
          expect(Math.hypot(a.u - b.u, a.r - b.r) * k).toBeGreaterThanOrEqual(CROWD_PX);
        }
      }
    }
  });

  it("tient la cadence avec un millier d'êtres (F-16) : des centaines de points au plus", () => {
    const started = performance.now();
    const beings = oceanBeings(state, show, SHOW_ALL, frame, scene.placed);
    const points = crowd(beings, 3);
    // Large marge : la machine de test peut être chargée ; le calcul prend quelques millisecondes.
    expect(performance.now() - started).toBeLessThan(1000);
    expect(points.length).toBeLessThan(beings.length);
  });
});
