import {
  createPlayer,
  DAY_MS,
  oceanRivals,
  playerCell,
  reachableDeposits,
  reachablePredators,
} from "@o27/core";
import { describe, expect, it } from "vitest";
import { beingsKey, crowd, CROWD_PX, keyMemo, oceanBeings, YOU_CLEAR_PX } from "./cutCrowd";
import type { Being } from "./cutCrowd";
import { planeFrame } from "./cutLayout";
import { cutScene } from "./cutScene";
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
const you = { u: 0, r: frame.r0 };
/** Une cellule loin des êtres d'un essai. */
const far = { u: 1000, r: 1000 };

describe("l'océan vu de loin n'est pas refait à chaque tic (F-16)", () => {
  it("le temps qui avance par tics de 250 ms ne change pas la clé ; la minute, la zone, les calques oui", () => {
    const key = beingsKey(state, show, SHOW_ALL, frame);
    const minuteStart = state.now - (state.now % 60_000);
    for (const now of [minuteStart, minuteStart + 250, minuteStart + 59_750]) {
      expect(beingsKey({ ...state, now }, show, SHOW_ALL, frame)).toBe(
        beingsKey({ ...state, now: minuteStart }, show, SHOW_ALL, frame),
      );
    }
    expect(beingsKey({ ...state, now: minuteStart + 60_000 }, show, SHOW_ALL, frame)).not.toBe(
      beingsKey({ ...state, now: minuteStart }, show, SHOW_ALL, frame),
    );
    expect(beingsKey({ ...state, zone: state.zone + 1 }, show, SHOW_ALL, frame)).not.toBe(key);
    expect(beingsKey(state, show, toggleLayer(SHOW_ALL, "rivals"), frame)).not.toBe(key);
    expect(beingsKey(state, { ...show, predators: false }, SHOW_ALL, frame)).not.toBe(key);
  });

  it("quatre tics dans la minute : les êtres sont listés une fois, et le regroupement garde sa liste", () => {
    const memo = keyMemo<readonly Being[]>();
    const minuteStart = state.now - (state.now % 60_000);
    let made = 0;
    const lists = [0, 250, 500, 750].map((tick) => {
      const at = { ...state, now: minuteStart + tick };
      return memo(beingsKey(at, show, SHOW_ALL, frame), () => {
        made += 1;
        return oceanBeings(at, show, SHOW_ALL, frame, scene.placed);
      });
    });
    expect(made).toBe(1);
    // La même liste, objet pour objet : le `useMemo` de `CutCrowd` ne refait pas le regroupement.
    for (const list of lists) expect(list).toBe(lists[0]);
    const next = { ...state, now: minuteStart + 60_000 };
    memo(beingsKey(next, show, SHOW_ALL, frame), () => {
      made += 1;
      return [];
    });
    expect(made).toBe(2);
  });
});

describe("tous les êtres de l'océan", () => {
  it("rivaux, gisements, prédateurs, et les lieux et proies de la goutte : aucun ne manque", () => {
    const beings = oceanBeings(state, show, SHOW_ALL, frame, scene.placed);
    const loose = scene.placed.filter((p) => p.target.kind === "place" || p.target.kind === "prey");
    const expected =
      oceanRivals(state).length +
      reachableDeposits(state).length +
      reachablePredators(state).length +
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
    const points = crowd([being("a", 0), being("b", 0.5), being("c", 10)], 20, far);
    expect(points.map((point) => point.count)).toEqual([2, 1]);
    expect(points[0]?.side).toBe("pve");
  });

  it("de camps différents, la pastille ne prend aucune couleur de camp", () => {
    const points = crowd([being("a", 0), being("b", 0.2, "pvp")], 20, far);
    expect(points).toHaveLength(1);
    expect(points[0]?.side).toBeNull();
  });

  it("dans l'océan entier, à tous les zooms de loin : aucun retiré, aucun point n'en touche un autre", () => {
    const beings = oceanBeings(state, show, SHOW_ALL, frame, scene.placed);
    for (const k of [3, 6, 11]) {
      const points = crowd(beings, k, you);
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

  it("votre cellule n'est jamais touchée : aucun point dans l'espace qu'elle garde", () => {
    const beings = oceanBeings(state, show, SHOW_ALL, frame, scene.placed);
    for (const k of [3, 6, 11]) {
      const points = crowd(beings, k, you);
      for (const point of points) {
        const gap = Math.hypot(point.at.u - you.u, point.at.r - you.r) * k;
        expect(gap).toBeGreaterThanOrEqual(YOU_CLEAR_PX - 1e-6);
      }
      expect(points.reduce((sum, point) => sum + point.count, 0)).toBe(beings.length);
    }
    // Même posé pile sur elle, un être est écarté, pas retiré.
    const onYou = crowd([{ id: "x", side: "pve", at: you }], 5, you);
    expect(onYou).toHaveLength(1);
    expect(
      Math.hypot((onYou[0]?.at.u ?? 0) - you.u, (onYou[0]?.at.r ?? 0) - you.r) * 5,
    ).toBeCloseTo(YOU_CLEAR_PX);
  });

  it("tient la cadence avec un millier d'êtres (F-16) : des centaines de points au plus", () => {
    const started = performance.now();
    const beings = oceanBeings(state, show, SHOW_ALL, frame, scene.placed);
    const points = crowd(beings, 3, you);
    // Large marge : la machine de test peut être chargée ; le calcul prend quelques millisecondes.
    expect(performance.now() - started).toBeLessThan(1000);
    expect(points.length).toBeLessThan(beings.length);
  });
});
