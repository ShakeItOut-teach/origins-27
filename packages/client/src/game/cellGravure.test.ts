import { createPlayer, describeCreature } from "@o27/core";
import { PIGMENT_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { CELL_STAGES, cellGravureUrl, cellPigment, cellStage } from "./cellGravure";
import { nearestPigment } from "./pigment";

/** Les fichiers du dossier public (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        existsSync: (path: URL) => boolean;
        statSync: (path: URL) => { size: number };
      };
    };
  }
).process.getBuiltinModule("node:fs");
const pub = new URL("../../public/", import.meta.url);

describe("la gravure de la cellule, au centre de la lame (ADR 0140)", () => {
  it("chaque stade a sa gravure, servie à part du paquet, légère", () => {
    for (const stage of CELL_STAGES) {
      const url = cellGravureUrl(stage);
      expect(url).toMatch(/^\/cellules\/cellule-[a-z]+\.webp$/);
      const file = new URL(`.${url}`, pub);
      expect(disk.existsSync(file), stage).toBe(true);
      // Réduite à 400 points : une gravure pèse moins de 56 Ko.
      expect(disk.statSync(file).size, stage).toBeLessThan(56 * 1024);
    }
  });

  it("le stade suit la zone, comme dans le prototype v3 : bactérie, eucaryote, colonie, pluricellulaire", () => {
    expect([0, 1, 2, 3, 4].map(cellStage)).toEqual([
      "bacterium",
      "bacterium",
      "eukaryote",
      "colony",
      "multicellular",
    ]);
  });

  it("une zone hors de la carte garde la gravure la plus proche", () => {
    expect(cellStage(-1)).toBe("bacterium");
    expect(cellStage(9)).toBe("multicellular");
    expect(cellStage(2.6)).toBe("eukaryote");
  });

  it("la teinte du joueur se pose sur la gravure : son pigment, ou le plus proche de sa teinte", () => {
    const base = createPlayer(7, 0, 1000);
    for (const pigment of PIGMENT_IDS) expect(cellPigment({ ...base, pigment })).toBe(pigment);
    const none = { ...base, pigment: null };
    expect(cellPigment(none)).toBe(nearestPigment(describeCreature(none).hue));
  });
});
