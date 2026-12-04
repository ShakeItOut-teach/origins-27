import { describe, expect, it } from "vitest";
import { SAVE_VERSION, createPlayer, deserializeState, isNewerSave, serializeState } from "./index";

describe("la version de sauvegarde de ce moteur (R-06)", () => {
  it("est celle qu'il écrit", () => {
    const state = createPlayer(1, 0, 0);
    expect(state.version).toBe(SAVE_VERSION);
    const written = JSON.parse(serializeState(state)) as { version: number };
    expect(written.version).toBe(SAVE_VERSION);
  });

  it("reconnaît une partie plus récente, qu'il ne sait pas relire", () => {
    const written = JSON.parse(serializeState(createPlayer(1, 0, 0))) as object;
    const newer = { ...written, version: 99 };
    expect(isNewerSave(newer)).toBe(true);
    expect(() => deserializeState(JSON.stringify(newer))).toThrow(TypeError);
    expect(isNewerSave({ version: SAVE_VERSION + 1 })).toBe(true);
  });

  it("ne prend pour plus récent ni sa version, ni une plus ancienne, ni une forme abîmée", () => {
    for (const value of [
      { version: SAVE_VERSION },
      { version: 1 },
      { version: "99" },
      { version: 99.5 },
      { version: Number.POSITIVE_INFINITY },
      {},
      null,
      "99",
      [99],
    ]) {
      expect(isNewerSave(value)).toBe(false);
    }
  });
});
