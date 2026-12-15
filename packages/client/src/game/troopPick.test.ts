import { describe, expect, it } from "vitest";
import { pickedTroop } from "./troopPick";

describe("la cellule fille choisie dans le Centrosome", () => {
  it("celle que le joueur a touchée, tant qu'il peut la faire naître", () => {
    expect(pickedTroop(["hunter", "swift"], "swift")).toBe("swift");
  });

  it("sans choix, la première qu'il peut faire naître", () => {
    expect(pickedTroop(["swift", "hunter"], null)).toBe("swift");
  });

  it("un choix qui n'est plus ouvert est oublié : une fermée n'a pas de barre", () => {
    expect(pickedTroop(["hunter", "swift"], "toxic")).toBe("hunter");
  });

  it("aucune ouverte : rien", () => {
    expect(pickedTroop([], "toxic")).toBeNull();
    expect(pickedTroop([], null)).toBeNull();
  });
});
