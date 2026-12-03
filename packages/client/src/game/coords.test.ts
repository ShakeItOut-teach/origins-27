import { depthAt } from "@o27/core";
import { describe, expect, it } from "vitest";
import { axisLabel, formatCoords, parseCoords, placeLine } from "./coords";
import { formatDepth } from "./text";

describe("les coordonnées d'une case", () => {
  it("s'écrivent est-ouest puis nord-sud, le nord en haut de la carte", () => {
    expect(formatCoords("fr", { x: 12, y: -40 })).toBe("12 E · 40 N");
    expect(formatCoords("fr", { x: -7, y: 3 })).toBe("7 O · 3 S");
    expect(formatCoords("en", { x: -7, y: 3 })).toBe("7 W · 3 S");
  });

  it("le centre de la terre ferme est 0 E · 0 N, sans signe moins", () => {
    expect(formatCoords("fr", { x: 0, y: 0 })).toBe("0 E · 0 N");
    expect(formatCoords("fr", { x: -0, y: -0 })).toBe("0 E · 0 N");
  });

  it("une case entre deux est arrondie à la case", () => {
    expect(formatCoords("fr", { x: 12.4, y: -39.6 })).toBe("12 E · 40 N");
  });

  it("une graduation porte un seul nombre et sa direction", () => {
    expect(axisLabel("fr", "x", 20)).toBe("20 E");
    expect(axisLabel("fr", "x", -20)).toBe("20 O");
    expect(axisLabel("fr", "y", -40)).toBe("40 N");
    expect(axisLabel("en", "y", 40)).toBe("40 S");
  });
});

describe("lire des coordonnées écrites par le joueur", () => {
  it("relit ce que le jeu écrit, dans les deux langues", () => {
    expect(parseCoords("12 E · 40 N")).toEqual({ x: 12, y: -40 });
    expect(parseCoords("7 O · 3 S")).toEqual({ x: -7, y: 3 });
    expect(parseCoords("7 W 3 S")).toEqual({ x: -7, y: 3 });
    expect(parseCoords("7w3s")).toEqual({ x: -7, y: 3 });
  });

  it("sans lettre, l'est et le nord sont positifs", () => {
    expect(parseCoords("12 40")).toEqual({ x: 12, y: -40 });
    expect(parseCoords("-12, -40")).toEqual({ x: -12, y: 40 });
  });

  it("refuse ce qui n'est pas deux nombres", () => {
    expect(parseCoords("")).toBeNull();
    expect(parseCoords("12")).toBeNull();
    expect(parseCoords("12 E 40 N 3")).toBeNull();
    expect(parseCoords("douze E quarante N")).toBeNull();
    expect(parseCoords("12 N 40 E")).toBeNull();
    expect(parseCoords("1".repeat(200))).toBeNull();
  });

  it("refuse une case hors de l'océan", () => {
    expect(parseCoords("400 E 0 N")).toBeNull();
    expect(parseCoords("0 E 9999 N")).toBeNull();
  });
});

describe("la ligne d'un lieu", () => {
  it("dit la zone, la profondeur et les coordonnées", () => {
    const spot = { x: 0, y: -120 };
    expect(placeLine("fr", spot, 0)).toBe(
      `Abysses · ${formatDepth(depthAt(0, -120), "fr")} m · 0 E · 120 N`,
    );
    expect(placeLine("en", spot, 0)).toBe(
      `Abyss · ${formatDepth(depthAt(0, -120), "en")} m · 0 E · 120 N`,
    );
  });
});
