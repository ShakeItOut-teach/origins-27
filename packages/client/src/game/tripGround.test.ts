import { describe, expect, it } from "vitest";
import { DESK, oceanLay, PHONE } from "./tripSwim.fixture";
import { ZOOM_STEP } from "./worldView";

describe("ce qu'une route de l'océan évite", () => {
  it.each([
    ["téléphone", PHONE],
    ["ordinateur", DESK],
  ] as const)("%s, hors du zoom de départ : ni boutons ni bord", (_, frame) => {
    const { ground } = oceanLay(4, frame);
    expect(ground.isFar).toBe(false);
    expect(ground.buttons.length).toBeGreaterThan(0);
    expect(ground.room).not.toBeNull();
    for (const zoom of [ZOOM_STEP, 1 / ZOOM_STEP]) {
      expect(oceanLay(4, frame, zoom).ground).toMatchObject({
        isFar: false,
        buttons: [],
        room: null,
      });
    }
  });
});
