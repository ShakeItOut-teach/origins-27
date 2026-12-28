import { describe, expect, it } from "vitest";
import {
  SAVE_VERSION,
  applyOrder,
  createPlayer,
  deserializeState,
  serializeState,
  shownPortrait,
} from "./index";
import { renumbered } from "./save-former.fixture";
import { SAVE_V38 } from "./saves-heros.fixture";
import { SAVE_V39 } from "./saves-portrait.fixture";

const PORTRAIT = '"portrait":{"figure":"heros-mosasaure","water":"cobalt","outline":"ferns"}';
const TITLE = '"apexTitle":"stegosaur"';

describe("l'exemple figé de la version 39 (B-20)", () => {
  it("se relit et se réécrit à l'identique, le portrait et le titre d'APEX compris", () => {
    expect(SAVE_V39).toContain(`${PORTRAIT},${TITLE}`);
    const state = deserializeState(SAVE_V39);
    expect(state.version).toBe(SAVE_VERSION);
    expect(state.portrait).toEqual({
      figure: "heros-mosasaure",
      water: "cobalt",
      outline: "ferns",
    });
    expect(state.apexTitle).toBe("stegosaur");
    expect(serializeState(state)).toBe(renumbered(SAVE_V39, 39));
  });

  it("sans choix ni titre lu, rien n'est écrit ; « lu, aucun » se garde", () => {
    const born = createPlayer(7, 1_800_000_000_000, 1_800_000_000_000);
    expect(serializeState(born)).not.toMatch(/"portrait"|"apexTitle"/);
    const read = { ...born, apexTitle: "none" as const };
    expect(serializeState(read)).toContain('"apexTitle":"none"');
    expect(deserializeState(serializeState(read))).toEqual(read);
    const chosen = applyOrder(
      read,
      { type: "choosePortrait", figure: "cell", water: "ochre", outline: "cilia" },
      read.now,
    );
    if (!chosen.ok) throw new Error(chosen.error);
    expect(deserializeState(serializeState(chosen.state))).toEqual(chosen.state);
  });

  it("un portrait ou un titre abîmé est refusé, jamais remplacé en silence", () => {
    const broken = [
      [PORTRAIT, '"portrait":"heros-mosasaure"'],
      [PORTRAIT, '"portrait":{"figure":"heros-mosasaure","water":"cobalt"}'],
      ['"figure":"heros-mosasaure"', '"figure":"licorne"'],
      ['"water":"cobalt"', '"water":"or"'],
      ['"outline":"ferns"', '"outline":"ferns","photo":"x"'],
      [TITLE, '"apexTitle":"licorne"'],
      [TITLE, '"apexTitle":7'],
    ] as const;
    for (const [from, to] of broken) {
      const save = SAVE_V39.replace(from, to);
      expect(save).not.toBe(SAVE_V39);
      expect(() => deserializeState(save)).toThrow(TypeError);
    }
  });
});

describe("une partie d'avant le portrait", () => {
  it("se relit sans portrait choisi, son titre pas encore lu, et montre sa cellule", () => {
    const state = deserializeState(SAVE_V38);
    expect([state.portrait, state.apexTitle]).toEqual([null, null]);
    expect(shownPortrait(state)).toEqual({
      figure: "cell",
      water: "night",
      outline: "membrane",
    });
  });

  it("un portrait écrit sous un numéro d'avant n'est pas cru", () => {
    const state = deserializeState(SAVE_V39.replace('"version":39', '"version":38'));
    expect([state.portrait, state.apexTitle]).toEqual([null, null]);
  });
});
