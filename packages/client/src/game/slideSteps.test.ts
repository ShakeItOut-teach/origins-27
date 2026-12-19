import { MICRO, createPlayer, levelDuration } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { buildProgress } from "./slideSteps";

const RICH = { sugar: 1e7 * MICRO, bricks: 1e7 * MICRO, proteins: 1e7 * MICRO } as const;

function player(tier: number, rich = true): PlayerState {
  const base = createPlayer(1, 0, 1000);
  return { ...base, tier, resources: rich ? { ...base.resources, ...RICH } : base.resources };
}

describe("le chantier vivant (ADR 0134) : la gravure s'encre au rythme du minuteur", () => {
  it("rien en chantier : pas de progression", () => {
    expect(buildProgress(player(1), "mitochondrion")).toBeNull();
  });

  it("à mi-chemin du minuteur, la moitié ; au bout, tout ; jamais hors de 0 à 1", () => {
    const base = player(1);
    const total = levelDuration(base, "mitochondrion", 1);
    const at = (left: number) =>
      buildProgress(
        {
          ...base,
          construction: {
            organelle: "mitochondrion",
            toLevel: 1,
            endsAt: base.now + left,
            helped: false,
          },
        },
        "mitochondrion",
      );
    expect(at(total / 2)).toBeCloseTo(0.5);
    expect(at(0)).toBe(1);
    expect(at(-5000)).toBe(1);
    expect(at(total * 3)).toBe(0);
    // Un autre organite n'est pas en chantier.
    expect(buildProgress(base, "vacuole")).toBeNull();
  });
});
