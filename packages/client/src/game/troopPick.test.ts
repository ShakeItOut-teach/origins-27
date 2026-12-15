import { describe, expect, it } from "vitest";
import { pickedTroop } from "./troopPick";

describe("la cellule fille choisie dans le Centrosome", () => {
  it("celle que le joueur a touchée", () => {
    expect(pickedTroop(["hunter", "toxic"], "toxic")).toBe("toxic");
  });

  it("sans choix, la première de la liste", () => {
    expect(pickedTroop(["toxic", "swift", "hunter"], null)).toBe("toxic");
  });

  it("un choix qui n'est plus à l'écran est oublié", () => {
    expect(pickedTroop(["hunter", "swift"], "armored")).toBe("hunter");
  });

  it("aucune : rien", () => {
    expect(pickedTroop([], null)).toBeNull();
  });
});
