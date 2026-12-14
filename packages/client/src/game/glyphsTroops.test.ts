import { BALANCE, TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { TROOP_DRAWINGS, troopLook } from "./glyphsTroops";

/** Les 19 cellules filles des rangs, sans celles des 27 chemins. */
const RANKED = TROOP_IDS.slice(0, 19);

describe("les silhouettes gravées des cellules filles (ADR 0107)", () => {
  it("chaque cellule fille a son dessin, et aucun dessin n'est en trop", () => {
    expect(Object.keys(TROOP_DRAWINGS).sort()).toEqual([...TROOP_IDS].sort());
  });

  it("deux cellules filles n'ont jamais le même dessin (charte G-04)", () => {
    const drawn = TROOP_IDS.map((id) => JSON.stringify(troopLook(id).layers));
    expect(new Set(drawn).size).toBe(TROOP_IDS.length);
  });

  it("l'étiquette dit le rang que la recherche au Réticulum ouvre (lot 3, ADR 0104)", () => {
    // Depuis le lot 3, un rang ne suit plus un palier : il s'ouvre au Réticulum, et la table le
    // porte. Le dessin ne peut pas dire un autre rang que la règle.
    const wrong = RANKED.filter((id) => TROOP_DRAWINGS[id].rank !== BALANCE.troops[id].rank);
    expect(wrong).toEqual([]);
  });

  it("les cinq rangs sont là, de 1 à 5", () => {
    expect(new Set(RANKED.map((id) => TROOP_DRAWINGS[id].rank))).toEqual(new Set([1, 2, 3, 4, 5]));
  });

  it("chaque morceau qui bouge a son point d'attache, sur la grille de 48", () => {
    const loose = TROOP_IDS.flatMap((id: TroopId) =>
      TROOP_DRAWINGS[id].pieces
        .filter((piece) => piece.motion !== undefined)
        .filter(
          (piece) =>
            piece.origin === undefined || piece.origin.some((value) => value < 0 || value > 48),
        )
        .map(() => id),
    );
    expect(loose).toEqual([]);
  });

  it("les morceaux couvrent toutes les couches, dans l'ordre", () => {
    for (const id of TROOP_IDS) {
      const look = troopLook(id);
      expect(look.parts.reduce((sum, part) => sum + part.count, 0)).toBe(look.layers.length);
    }
  });

  it("la silhouette se calcule une fois : la gravure garde ses hachures en mémoire", () => {
    expect(troopLook("hunter")).toBe(troopLook("hunter"));
  });
});
