import { createPlayer } from "@o27/core";
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { cellSlots } from "./cellSlots";

const start = createPlayer(7, 0, 0);

describe("les médaillons de la cellule (complexité progressive)", () => {
  it("à chaque palier, seuls les bâtiments ouverts existent à l'écran", () => {
    for (let tier = 0; tier <= 12; tier += 1) {
      const shown = cellSlots({ ...start, tier }).map((slot) => slot.id);
      expect(shown).toEqual(ORGANELLE_IDS.filter((id) => BALANCE.organelles[id].tier <= tier));
    }
    expect(cellSlots({ ...start, tier: 3 }).map((slot) => slot.id)).not.toContain("nursery");
    expect(cellSlots({ ...start, tier: 4 }).map((slot) => slot.id)).toContain("nursery");
    expect(cellSlots({ ...start, tier: 9 })).toHaveLength(ORGANELLE_IDS.length);
  });

  it("dit ce que montre chaque médaillon : bâti, en chantier, en file, prêt à bâtir", () => {
    const state = {
      ...start,
      tier: 9,
      organelles: { ...start.organelles, nucleus: 2, ribosome: 1 },
      construction: { organelle: "golgi" as const, toLevel: 1, endsAt: 5000, helped: false },
      buildQueue: [{ organelle: "ribosome" as const, toLevel: 2, paid: { sugar: 0, bricks: 0 } }],
    };
    const of = (id: string) => cellSlots(state).find((slot) => slot.id === id);
    expect(of("nucleus")?.looks).toBe("is-core is-built");
    expect(of("ribosome")).toMatchObject({ level: 1, queued: 1, looks: "is-built" });
    expect(of("golgi")).toMatchObject({ endsAt: 5000, looks: "is-building" });
    // Un chantier en cours : aucune case libre n'appelle le doigt.
    expect(of("lysosome")?.looks).toBe("");
  });

  it("une case libre que l'on peut payer appelle le doigt", () => {
    const cost = BALANCE.organelles.ribosome.buildCost;
    const rich = {
      ...start,
      tier: 2,
      resources: {
        ...start.resources,
        sugar: cost.sugar * 1_000_000,
        bricks: cost.bricks * 1_000_000,
      },
    };
    expect(cellSlots(rich).find((slot) => slot.id === "ribosome")?.looks).toBe("is-ready");
  });
});
