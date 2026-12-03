import type { MuseumPlate } from "@o27/core";
import { describe, expect, it } from "vitest";
import { plateLines } from "./plate";

const PLATE: MuseumPlate = {
  season: 1,
  name: "Velox abyssi",
  cousin: "trilobite",
  rank: 3,
  of: 500,
  league: 1,
  lineage: "dromaeosaur",
  place: 12,
  crisis: "meteor",
};

describe("les lignes d'une planche du Muséum", () => {
  it("dit chaque ligne en une seule phrase, en français et en anglais", () => {
    expect(plateLines(PLATE, "fr")).toEqual({
      figure: "dromaeosaur",
      rank: "Rang 3 sur 500 · Prédateur",
      cousin: "Cousin fossile : Trilobite",
      lineage: "Dromaéosaure · 12e à sortir des eaux",
      survivor: "Survivant : Impact de météorite",
    });
    expect(plateLines(PLATE, "en").cousin).toBe("Fossil cousin: Trilobite");
  });

  it("restée dans l'eau, sans crise traversée : ni figure ni survivant", () => {
    const lines = plateLines({ ...PLATE, lineage: "", place: 0, crisis: "" }, "fr");
    expect(lines.figure).toBeNull();
    expect(lines.lineage).toBe("restée dans l’eau");
    expect(lines.survivor).toBeNull();
  });

  it("écarte un nom que le jeu ne connaît pas, sans fabriquer de clé", () => {
    const lines = plateLines({ ...PLATE, cousin: "licorne", lineage: "dragon", crisis: "x" }, "fr");
    expect(lines.cousin).toBeNull();
    expect(lines.figure).toBeNull();
    expect(lines.lineage).toBe("restée dans l’eau");
    expect(lines.survivor).toBeNull();
  });
});
