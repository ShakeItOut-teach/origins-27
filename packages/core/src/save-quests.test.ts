import { describe, expect, it } from "vitest";
import { deserializeState, serializeState } from "./index";
import { renumbered } from "./save-former.fixture";
import { SAVE_V46 } from "./saves-premiere-attaque.fixture";
import { SAVE_V47 } from "./saves-quetes.fixture";

describe("l'exemple figé de la version 47 (B-20, ADR 0247)", () => {
  it("ne change que de numéro, l'allié visé compris", () => {
    expect(SAVE_V47).toContain('"version":47');
    const state = deserializeState(SAVE_V47);
    expect(state.quests?.items[0]?.toward).toEqual({
      ...{ slot: 212, x: -41, y: 37, fromX: -60, fromY: 52 },
    });
    expect(serializeState(state)).toBe(renumbered(SAVE_V47, 47));
  });

  it("une partie de la version 46 garde ses quêtes et ne change que de numéro (C-16)", () => {
    const state = deserializeState(SAVE_V46);
    expect(serializeState(state)).toBe(renumbered(SAVE_V46, 46));
  });

  it("refuse une quête inconnue, abîmée, ou un allié qui manque", () => {
    const { toward, ...rest } = deserializeState(SAVE_V47).quests?.items[0] ?? {};
    const swap = (quest: object) =>
      SAVE_V47.replace(JSON.stringify({ ...rest, toward }), JSON.stringify(quest));
    expect(() => deserializeState(swap({ ...rest, toward }))).not.toThrow();
    for (const bad of [
      rest,
      { ...rest, toward, id: "moon" },
      { ...rest, toward, progress: 7 },
      { ...rest, toward, target: 0 },
      { ...rest, toward, claimed: 1 },
      { ...rest, toward: { ...toward, x: "1" } },
    ])
      expect(() => deserializeState(swap(bad)), JSON.stringify(bad)).toThrow(TypeError);
  });
});
