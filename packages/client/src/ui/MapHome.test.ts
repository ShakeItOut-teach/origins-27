import { PLAIN_PORTRAIT } from "@o27/data";
import { describe, expect, it } from "vitest";
import { ownLook } from "../game/playerLook";
import { propsOf } from "./heldHooks.fixture";
import { MapHome } from "./MapHome";
import { state } from "./mapView.fixture";
import { PlayerFace } from "./PlayerFace";

describe("sa cellule sur la carte (ADR 0193)", () => {
  it("porte le portrait que le joueur a choisi, celui que les autres voient", () => {
    const chosen = { ...PLAIN_PORTRAIT, water: "violet", outline: "cilia" } as const;
    const home = MapHome({
      state: { ...state, portrait: chosen },
      x: 0,
      y: 0,
      size: "case",
      label: "",
      testId: "map-home",
      onOpen: () => undefined,
    });
    const shown = propsOf(home, PlayerFace);
    expect(shown).toMatchObject({ look: { ...chosen, seed: state.slot }, size: "case" });
    expect(shown?.look).toEqual(ownLook({ ...state, portrait: chosen }));
  });
});
