import { describe, expect, it } from "vitest";
import { applyOrder, deserializeState, serializeState } from "./index";
import { renumbered } from "./save-former.fixture";
import { SAVE_V49 } from "./saves-ligue.fixture";
import { SAVE_V48 } from "./saves-premiere-heure.fixture";

const COFFRE = '"heroChests":4';

describe("l'exemple figé de la version 49 : les coffres de héros d'un coffre de ligue (B-20, ADR 0250)", () => {
  it("se relit et se réécrit dans la version courante, le coffre d'avant sans coffre de héros", () => {
    const state = deserializeState(SAVE_V49);
    expect(state.chests.map(({ kind, heroChests }) => [kind, heroChests])).toEqual([
      ["quest", undefined],
      ["league", 4],
    ]);
    expect(serializeState(state)).toBe(renumbered(SAVE_V49, 49));
  });

  it("le coffre relu donne bien ses coffres de héros", () => {
    const state = deserializeState(SAVE_V49);
    const opened = applyOrder(state, { type: "openReward", index: 1 }, state.now);
    if (!opened.ok) throw new Error(opened.error);
    expect(opened.state.heroes.chests).toBe(state.heroes.chests + 4);
  });

  it("une partie de la version 48 ne change que de numéro (C-16)", () => {
    expect(serializeState(deserializeState(SAVE_V48))).toBe(renumbered(SAVE_V48, 48));
  });

  it("refuse un nombre de coffres abîmé", () => {
    for (const bad of ["0", "-1", "1.5", '"4"', "null"]) {
      const text = SAVE_V49.replace(COFFRE, `"heroChests":${bad}`);
      expect(() => deserializeState(text), bad).toThrow(TypeError);
    }
  });
});
