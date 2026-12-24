import { depthAt, oceanRadius } from "@o27/core";
import { describe, expect, it } from "vitest";
import {
  axisLabel,
  coordsHint,
  coordsRefusal,
  formatCoords,
  placeLine,
  readCoords,
} from "./coords";
import { formatDepth } from "./text";

describe("les coordonnées d'une case", () => {
  it("s'écrivent est-ouest puis nord-sud, le nord en haut de la carte", () => {
    expect(formatCoords("fr", { x: 12, y: -40 })).toBe("12\u00A0E · 40\u00A0N");
    expect(formatCoords("fr", { x: -7, y: 3 })).toBe("7\u00A0O · 3\u00A0S");
    expect(formatCoords("en", { x: -7, y: 3 })).toBe("7\u00A0W · 3\u00A0S");
  });

  it("une coordonnée copiée se relit, dans les deux langues", () => {
    for (const lang of ["fr", "en"] as const)
      for (const spot of [
        { x: 12, y: -40 },
        { x: -7, y: 3 },
      ])
        expect(readCoords(formatCoords(lang, spot))).toEqual({ spot });
  });

  it("le centre de la terre ferme est 0\u00A0E · 0 N, sans signe moins", () => {
    expect(formatCoords("fr", { x: 0, y: 0 })).toBe("0\u00A0E · 0\u00A0N");
    expect(formatCoords("fr", { x: -0, y: -0 })).toBe("0\u00A0E · 0\u00A0N");
  });

  it("une case entre deux est arrondie à la case", () => {
    expect(formatCoords("fr", { x: 12.4, y: -39.6 })).toBe("12\u00A0E · 40\u00A0N");
  });

  it("une graduation porte un seul nombre et sa direction", () => {
    expect(axisLabel("fr", "x", 20)).toBe("20\u00A0E");
    expect(axisLabel("fr", "x", -20)).toBe("20\u00A0O");
    expect(axisLabel("fr", "y", -40)).toBe("40\u00A0N");
    expect(axisLabel("en", "y", 40)).toBe("40\u00A0S");
  });
});

describe("lire des coordonnées écrites par le joueur", () => {
  it("relit ce que le jeu écrit, dans les deux langues", () => {
    expect(readCoords("12 E · 40 N")).toEqual({ spot: { x: 12, y: -40 } });
    expect(readCoords("7 O · 3 S")).toEqual({ spot: { x: -7, y: 3 } });
    expect(readCoords("7 W 3 S")).toEqual({ spot: { x: -7, y: 3 } });
    expect(readCoords("7w3s")).toEqual({ spot: { x: -7, y: 3 } });
  });

  it("sans lettre, l'est et le nord sont positifs", () => {
    expect(readCoords("12 40")).toEqual({ spot: { x: 12, y: -40 } });
    expect(readCoords("-12, -40")).toEqual({ spot: { x: -12, y: 40 } });
  });

  it("refuse ce qui n'est pas deux nombres", () => {
    expect(readCoords("")).toEqual({ problem: "unreadable" });
    expect(readCoords("12")).toEqual({ problem: "unreadable" });
    expect(readCoords("12 E 40 N 3")).toEqual({ problem: "unreadable" });
    expect(readCoords("douze E quarante N")).toEqual({ problem: "unreadable" });
    expect(readCoords("12 N 40 E")).toEqual({ problem: "unreadable" });
    expect(readCoords("1".repeat(200))).toEqual({ problem: "unreadable" });
  });

  it("refuse une case hors de l'océan", () => {
    expect(readCoords("400 E 0 N")).toEqual({ problem: "outside" });
    expect(readCoords("0 E 9999 N")).toEqual({ problem: "outside" });
  });

  it("le refus dit ce qui manque : deux nombres, ou des nombres dans l'océan", () => {
    expect(readCoords("abc")).toEqual({ problem: "unreadable" });
    expect(readCoords("400 E 0 N")).toEqual({ problem: "outside" });
    expect(readCoords("12 E 40 N")).toEqual({ spot: { x: 12, y: -40 } });
    expect(coordsRefusal("fr", "unreadable")).toBe("Écrivez deux nombres, par exemple 12 E 40 N.");
    expect(coordsRefusal("fr", "outside")).toBe(
      `C’est hors de l’océan\u00a0: chaque nombre va jusqu’à ${String(oceanRadius())}.`,
    );
    expect(coordsRefusal("en", "outside")).toContain(String(oceanRadius()));
  });
});

describe("ce que l'alerte d'« Aller à » montre", () => {
  it("illisible : l'exemple à recopier, qui se lit lui-même", () => {
    for (const lang of ["fr", "en"] as const) {
      expect("spot" in readCoords(coordsHint(lang, "unreadable"))).toBe(true);
    }
  });

  it("hors de l'océan : de 0 au bord, avec le trait des textes", () => {
    expect(coordsHint("fr", "outside")).toBe(`0–${String(oceanRadius())}`);
  });
});

describe("la ligne d'un lieu", () => {
  it("dit la zone, la profondeur et les coordonnées", () => {
    const spot = { x: 0, y: -120 };
    expect(placeLine("fr", spot, 0)).toBe(
      `Abysses · ${formatDepth(depthAt(0, -120), "fr")}\u00A0m · 0\u00A0E · 120\u00A0N`,
    );
    expect(placeLine("en", spot, 0)).toBe(
      `Abyss · ${formatDepth(depthAt(0, -120), "en")}\u00A0m · 0\u00A0E · 120\u00A0N`,
    );
  });
});
