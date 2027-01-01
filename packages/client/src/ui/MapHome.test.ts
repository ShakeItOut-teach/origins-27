import { describe, expect, it } from "vitest";
import { propsOf } from "./heldHooks.fixture";
import { MapCell } from "./MapCell";
import { MapHome } from "./MapHome";
import { state } from "./mapView.fixture";

describe("sa cellule sur la carte (ADR 0281)", () => {
  it("montre sa vraie cellule, celle de l'onglet Cellule, et non sa photo de profil", () => {
    const home = MapHome({
      state,
      lang: "fr",
      x: 0,
      y: 0,
      size: "case",
      label: "",
      testId: "map-home",
      onOpen: () => undefined,
    });
    expect(propsOf(home, MapCell)).toEqual({ state, size: "case" });
  });
});
