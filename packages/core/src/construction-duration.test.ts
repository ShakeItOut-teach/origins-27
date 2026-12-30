import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  MICRO,
  SAVE_VERSION,
  advance,
  applyOrder,
  createPlayer,
  deserializeState,
  levelDuration,
  serializeState,
} from "./index";
import type { PlayerState } from "./index";
import { renumbered } from "./save-former.fixture";
import { SAVE_V52 } from "./saves-gravure.fixture";
import { SAVE_V49 } from "./saves-ligue.fixture";

const NOW = 1_800_000_000_000;
const HOUR = 3_600_000;
const RICH = { sugar: 1e7 * MICRO, bricks: 1e7 * MICRO, proteins: 1e7 * MICRO } as const;
const WORKS = '"endsAt":1800788198660,"durationMs":168075,"helped":true';

function player(more: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, NOW - HOUR, NOW, { worldSeed: 27, slot: 4 });
  const organelles = { ...base.organelles, nucleus: 5, vacuole: 1, mitochondrion: 1, nursery: 1 };
  return { ...base, tier: 8, organelles, resources: { ...base.resources, ...RICH }, ...more };
}

function done(state: PlayerState, order: Order, now = state.now): PlayerState {
  const step = applyOrder(state, order, now);
  if (!step.ok) throw new Error(step.error);
  return step.state;
}

describe("un chantier garde la durée qu'il avait au démarrage", () => {
  it("la durée du niveau, posée au lancement, et la fin qui va avec", () => {
    const state = player();
    const started = done(state, { type: "upgrade", organelle: "vacuole" });
    const durationMs = levelDuration(state, "vacuole", 2);
    expect(started.construction).toMatchObject({ endsAt: NOW + durationMs, durationMs });
  });

  it("le suivant de la file prend la durée de l'instant où il démarre, gène pris entre-temps compris", () => {
    const first = done(player(), { type: "upgrade", organelle: "vacuole" });
    const queued = done(first, { type: "upgrade", organelle: "mitochondrion" });
    const endsAt = queued.construction?.endsAt ?? 0;
    const quicker = { ...queued, mutations: [...queued.mutations, "quickDivision" as const] };
    expect(quicker.construction?.durationMs).toBe(queued.construction?.durationMs);
    const next = advance(quicker, endsAt).state;
    const durationMs = levelDuration(next, "mitochondrion", 2);
    expect(durationMs).toBeLessThan(levelDuration(queued, "mitochondrion", 2));
    expect(next.construction).toMatchObject({
      organelle: "mitochondrion",
      endsAt: endsAt + durationMs,
      durationMs,
    });
  });

  it("un accélérateur avance la fin, la durée du départ reste", () => {
    const construction = {
      organelle: "wall" as const,
      toLevel: 4,
      endsAt: NOW + 5 * HOUR,
      durationMs: 6 * HOUR,
      helped: true,
    };
    const boosted = done(player({ boostMs: 2 * HOUR, construction }), {
      type: "useBoost",
      target: "construction",
    });
    expect(boosted.construction).toEqual({ ...construction, endsAt: NOW + 4 * HOUR });
  });
});

describe("l'exemple figé de la version 52 : la durée du chantier (B-20)", () => {
  it("se relit et ne change que d'unité d'énergie, même quand un gène pris depuis raccourcit le niveau", () => {
    expect(SAVE_V52).toContain('"version":52');
    expect(SAVE_V52).toContain(WORKS);
    const state = deserializeState(SAVE_V52);
    expect(state.construction?.durationMs).toBe(168_075);
    expect(levelDuration(state, "plasmid", 3)).toBeLessThan(168_075);
    expect(state).toMatchObject({ startBoostMs: 2_700_000, autoNext: "-2:3" });
    expect(state.heroes.essences?.followed).toBe("heros-mosasaure");
    expect(serializeState(state)).toBe(renumbered(SAVE_V52, 52));
    expect(deserializeState(serializeState(state))).toEqual(state);
  });

  it("une partie de la version 49 prend la durée du niveau sur l'état relu, et rien d'autre ne change", () => {
    const state = deserializeState(SAVE_V49);
    expect(state.version).toBe(SAVE_VERSION);
    expect(state.construction?.durationMs).toBe(levelDuration(state, "plasmid", 3));
    expect(serializeState(state)).toBe(renumbered(SAVE_V49, 49));
  });

  it("un chantier lancé avant la 52 ne dure jamais moins que le temps qui lui reste", () => {
    const ending = (endsAt: number) =>
      deserializeState(SAVE_V49.replace('"endsAt":1800788198660', `"endsAt":${String(endsAt)}`))
        .construction?.durationMs;
    const { now } = deserializeState(SAVE_V49);
    expect(ending(now + 200_000)).toBe(200_000);
    expect(ending(now + 100_000)).toBe(168_075);
    expect(ending(now - 1_000)).toBe(168_075);
  });

  it("refuse une durée absente ou abîmée", () => {
    for (const bad of ["", '"durationMs":-1,', '"durationMs":1.5,', '"durationMs":"9",']) {
      const text = SAVE_V52.replace(WORKS, WORKS.replace('"durationMs":168075,', bad));
      expect(text).not.toBe(SAVE_V52);
      expect(() => deserializeState(text), bad).toThrow(TypeError);
    }
  });

  it("un chantier d'ancienne version au niveau démesuré se relit sans calcul sans fin", () => {
    const text = SAVE_V49.replace('"toLevel":3,"endsAt"', '"toLevel":900000000,"endsAt"');
    expect(text).not.toBe(SAVE_V49);
    const state = deserializeState(text);
    expect(Number.isSafeInteger(state.construction?.durationMs)).toBe(true);
  });
});
