import { createPlayer } from "@o27/core";
import { BALANCE, ORGANELLE_IDS, RETIRED_ORGANELLES, elementTier } from "@o27/data";
import { describe, expect, it } from "vitest";
import { cellSlots, coreSlots, ringSlots } from "./cellSlots";

const start = createPlayer(7, 0, 0);

describe("les médaillons de la cellule (ADR 0104, complexité progressive)", () => {
  it("à chaque palier, seuls les bâtiments ouverts existent à l'écran", () => {
    for (const troopRank of [1, 2]) {
      const closed = troopRank === 1 ? [...RETIRED_ORGANELLES, "spliceosome"] : RETIRED_ORGANELLES;
      for (let tier = 0; tier <= 12; tier += 1) {
        const shown = cellSlots({ ...start, tier, troopRank }).map((slot) => slot.id);
        expect(shown).toEqual(
          ORGANELLE_IDS.filter((id) => BALANCE.organelles[id].tier <= tier && !closed.includes(id)),
        );
      }
    }
    expect(cellSlots({ ...start, tier: 3 }).map((slot) => slot.id)).not.toContain("plasmid");
    expect(cellSlots({ ...start, tier: 4 }).map((slot) => slot.id)).toContain("plasmid");
    expect(cellSlots({ ...start, tier: 9 })).toHaveLength(11);
    expect(cellSlots({ ...start, tier: 9 }).map((slot) => slot.id)).not.toContain("junctions");
  });

  it("au cœur de la cellule, le Noyau seul, dès la naissance (ADR 0279)", () => {
    for (const tier of [0, 1]) {
      expect(coreSlots({ ...start, tier }).map((slot) => slot.id)).toEqual(["nucleus"]);
    }
  });

  it("le tour de la lame : les deux bâtiments de production d'abord, la maison des héros à son palier (ADR 0172, ADR 0279)", () => {
    const ring = (tier: number) => ringSlots({ ...start, tier }).map((slot) => slot.id);
    expect(ring(0)).toEqual(["mitochondrion", "ribosome"]);
    expect(ring(elementTier("heroes") - 1)).not.toContain("symbiosome");
    expect(ring(elementTier("heroes"))).toContain("symbiosome");
    expect(ring(4)).toEqual(
      cellSlots({ ...start, tier: 4 })
        .map((slot) => slot.id)
        .filter((id) => id !== "nucleus"),
    );
    expect(ring(4).length).toBeGreaterThan(ring(0).length);
  });

  it("dit ce que montre chaque médaillon : bâti, en chantier, en file, prêt à bâtir", () => {
    const state = {
      ...start,
      tier: 9,
      organelles: { ...start.organelles, nucleus: 2, plasmid: 1 },
      construction: {
        organelle: "reticulum" as const,
        toLevel: 1,
        endsAt: 5000,
        durationMs: 5000,
        helped: false,
      },
      buildQueue: [{ organelle: "plasmid" as const, toLevel: 2, paid: { sugar: 0, bricks: 0 } }],
    };
    const of = (id: string) => cellSlots(state).find((slot) => slot.id === id);
    expect(of("nucleus")?.looks).toBe("is-core is-built");
    expect(of("plasmid")).toMatchObject({ level: 1, queued: 1, looks: "is-built" });
    expect(of("reticulum")).toMatchObject({ endsAt: 5000, looks: "is-building" });
    expect(of("receptor")?.looks).toBe("");
    expect(of("junctions")).toBeUndefined();
  });
});
