import { describe, expect, it } from "vitest";
import { createPlayer, deserializeState, serializeState } from "./index";
import type { PlayerState } from "./index";

const NOW = 1_800_000_000_000;
const fought: PlayerState = {
  ...createPlayer(7, NOW, NOW),
  duels: {
    day: 1,
    targets: { "9": 2 },
    guarded: { "4": 1, "12": 3 },
    week: 1,
    lost: { sugar: 5, bricks: 6, proteins: 7 },
  },
};
const saved = (duels: object): string =>
  JSON.stringify({ ...(JSON.parse(serializeState(fought)) as object), duels });

describe("les compteurs des combats entre humains dans la sauvegarde (ADR 0173, B-20)", () => {
  it("les défenses du jour survivent à la relecture", () => {
    expect(deserializeState(serializeState(fought)).duels).toEqual(fought.duels);
  });

  it("une partie sans le compte des défenses se relit avec un compte vide", () => {
    const { guarded, ...before } = fought.duels;
    expect(Object.keys(guarded)).toHaveLength(2);
    expect(deserializeState(saved(before)).duels).toEqual({ ...before, guarded: {} });
  });

  it("une place ou un compte abîmé est oublié, le reste est gardé", () => {
    const broken = { ...fought.duels, guarded: { "4": 1, "12": -1, x: 2, "5": "3" } };
    expect(deserializeState(saved(broken)).duels.guarded).toEqual({ "4": 1 });
  });
});
