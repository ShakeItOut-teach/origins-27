import { MICRO, createPlayer, partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { birthPath } from "./birthPath";

const T0 = 1_800_000_000_000;
const cost = (sugar: number, bricks = 0, proteins = 0) => ({
  sugar: sugar * MICRO,
  bricks: bricks * MICRO,
  proteins: proteins * MICRO,
});

function player(built: Partial<PlayerState["organelles"]> = {}): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 8,
    organelles: { ...base.organelles, mitochondrion: 5, vacuole: 6, nucleus: 9, ...built },
  };
}

describe("il manque de quoi faire naître : par où l'avoir (G-38)", () => {
  it("la production l'apporte : dans combien de temps", () => {
    expect(birthPath(player(), cost(50))).toMatchObject({ kind: "wait" });
  });

  it("des protéines : la chasse", () => {
    expect(birthPath(player(), cost(50, 0, 5))).toEqual({ kind: "hunt" });
  });

  it("rien ne produit la ressource : l'organite à bâtir", () => {
    const path = birthPath(player(), cost(0, 20));
    expect(path.kind).toBe("build");
  });

  it("les cellules filles mangent toute la production : il le dit", () => {
    const hungry = { ...player(), troops: partyOf({ hunter: 5000 }) };
    expect(birthPath(hungry, cost(50))).toEqual({ kind: "eaten" });
  });

  it("le prix dépasse la réserve : la Vacuole, à bâtir ou à améliorer", () => {
    expect(birthPath(player(), cost(1e9))).toEqual({ kind: "store", build: false });
    expect(birthPath(player({ vacuole: 0 }), cost(1e9))).toEqual({ kind: "store", build: true });
    const top = birthPath(player({ vacuole: 60, nucleus: 60 }), cost(Infinity));
    expect(top.kind).toBe("storeTop");
  });
});
