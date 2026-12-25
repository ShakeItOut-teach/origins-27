import { SOUND_DEFAULTS, SOUND_EARLY_CUT_MS, SOUND_GESTURES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { gestureLabel } from "./gesture-stats";
import { guardScreenText } from "./guardText";
import { changeGestures, openingGestures, volumeStep } from "./soundMeasure";

describe("les mesures du son (règle C-17)", () => {
  it("un volume tombe dans sa tranche", () => {
    expect([0, 0.05, 0.25, 0.3, 0.5, 0.75, 0.8, 1].map(volumeStep)).toEqual([
      0, 1, 1, 2, 2, 3, 4, 4,
    ]);
  });

  it("à l'ouverture : le son selon l'appareil, et les deux volumes", () => {
    expect(openingGestures(SOUND_DEFAULTS, "phone")).toEqual([
      "sndOnPhone",
      "musQuarter",
      "fxThreeQuarters",
    ]);
    expect(openingGestures({ on: false, music: 0, effects: 1 }, "desktop")).toEqual([
      "sndOffDesktop",
      "musZero",
      "fxFull",
    ]);
    expect(openingGestures(SOUND_DEFAULTS, "tablet")[0]).toBe("sndOnTablet");
  });

  it("couper le son tôt ou tard, couper la musique, couper les effets", () => {
    const off = { ...SOUND_DEFAULTS, on: false };
    expect(changeGestures(SOUND_DEFAULTS, off, SOUND_EARLY_CUT_MS - 1)).toEqual(["sndCutEarly"]);
    expect(changeGestures(SOUND_DEFAULTS, off, SOUND_EARLY_CUT_MS)).toEqual(["sndCutLater"]);
    expect(changeGestures(SOUND_DEFAULTS, { ...SOUND_DEFAULTS, music: 0, effects: 0 }, 0)).toEqual([
      "musCut",
      "fxCut",
    ]);
    expect(changeGestures(off, SOUND_DEFAULTS, 0)).toEqual([]);
  });

  it("chaque mesure a un nom lisible, en français et en anglais", () => {
    for (const gesture of SOUND_GESTURES) {
      const key = gestureLabel(gesture);
      if (key === null) throw new Error("nom attendu");
      expect(guardScreenText("fr", key)).not.toBe(key);
      expect(guardScreenText("en", key)).not.toBe(key);
    }
  });
});
