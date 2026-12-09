import { describe, expect, it } from "vitest";
import { pickedTroop } from "./troopPick";

describe("la cellule fille choisie dans le Centrosome", () => {
  const open = (troop: string): boolean => troop !== "toxic";

  it("celle que le joueur a touchée, même fermée : sa barre dit comment l'ouvrir", () => {
    expect(pickedTroop(["hunter", "toxic"], open, "toxic")).toBe("toxic");
  });

  it("sans choix, la première qu'il peut faire naître", () => {
    expect(pickedTroop(["toxic", "swift", "hunter"], open, null)).toBe("swift");
  });

  it("un choix qui n'est plus à l'écran est oublié", () => {
    expect(pickedTroop(["hunter", "swift"], open, "armored")).toBe("hunter");
  });

  it("toutes fermées : la première ; aucune : rien", () => {
    expect(pickedTroop(["toxic"], open, null)).toBe("toxic");
    expect(pickedTroop([], open, null)).toBeNull();
  });
});
