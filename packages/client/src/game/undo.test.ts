import { MICRO, applyOrder, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { undoOrder } from "./undo";

const SEASON = 1_800_000_000_000;

/** Un joueur qui vient de lancer le Noyau au niveau suivant. */
function launched(): PlayerState {
  const base = createPlayer(7, SEASON, SEASON + 3_600_000, { worldSeed: 27, slot: 4 });
  const state: PlayerState = {
    ...base,
    tier: 2,
    counters: { ...base.counters, harvests: 10, organellesBuilt: 3, mutationsChosen: 1 },
    // Ce que le Noyau 2 demande, au rang 1 (rotation du lot 3).
    organelles: { ...base.organelles, nucleus: 1, mitochondrion: 1, vacuole: 1, cilia: 1 },
    resources: { sugar: 1000 * MICRO, bricks: 1000 * MICRO, proteins: 0 },
  };
  const result = applyOrder(state, { type: "upgrade", organelle: "nucleus" }, state.now);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}

describe("« Annuler » dans la minute (QV-12)", () => {
  it("juste après le lancement : l'ordre du chantier, et lui seul", () => {
    const state = launched();
    expect(undoOrder(state, "construction")).toEqual({ type: "undoStart", target: "construction" });
    expect(undoOrder(state, "research")).toBeNull();
    expect(undoOrder(state, "training")).toBeNull();
  });

  it("la fin de la minute ferme tout", () => {
    const state = launched();
    const until = state.undo?.until ?? 0;
    expect(undoOrder({ ...state, now: until }, "construction")).not.toBeNull();
    expect(undoOrder({ ...state, now: until + 1 }, "construction")).toBeNull();
  });

  it("l'ordre offert, le moteur l'accepte et rend tout", () => {
    const state = launched();
    const order = undoOrder(state, "construction");
    if (order === null) throw new Error("rien à annuler");
    const result = applyOrder(state, order, state.now);
    expect(result.ok).toBe(true);
    if (result.ok) expect(undoOrder(result.state, "construction")).toBeNull();
  });
});
