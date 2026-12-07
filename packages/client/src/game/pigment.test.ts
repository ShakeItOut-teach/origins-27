import { PIGMENT_HUES, PIGMENT_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { nearestPigment, pigmentGestures, swatchColor, washColor } from "./pigment";

describe("le nuancier de la cellule (ADR 0075)", () => {
  it("propose le pigment le plus proche de la teinte que la cellule a déjà", () => {
    for (const id of PIGMENT_IDS) expect(nearestPigment(PIGMENT_HUES[id])).toBe(id);
    expect(nearestPigment(0)).toBe("madder");
    expect(nearestPigment(359)).toBe("madder");
    expect(nearestPigment(170)).toBe("verdigris");
    expect(nearestPigment(230)).toBe("cobalt");
  });

  it("propose toujours un pigment, quelle que soit la teinte", () => {
    for (let hue = 0; hue < 360; hue += 1) expect(PIGMENT_IDS).toContain(nearestPigment(hue));
  });

  it("donne une couleur par pigment, de la teinte du pigment", () => {
    expect(swatchColor("cobalt")).toBe("hsl(220 34% 52%)");
    expect(washColor("madder")).toBe("hsl(340 45% 42%)");
  });

  it("compte le pigment gardé, choisi ou changé, et le pigment pris", () => {
    const born = { birth: true, suggested: "ochre" } as const;
    expect(pigmentGestures("ochre", born)).toEqual(["pigKept", "pigOchre"]);
    expect(pigmentGestures("cobalt", born)).toEqual(["pigBorn", "pigCobalt"]);
    expect(pigmentGestures("violet", { birth: false })).toEqual(["pigChanged", "pigViolet"]);
  });
});
