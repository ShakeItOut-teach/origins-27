// Le chemin vers l'APEX, montré avant la sortie (BP-04, G-38) : les organites sous le niveau
// demandé, même quand la zone retient encore le joueur.
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { ZONE_COUNT, apexNeeds, apexOffer, createPlayer } from "./index";
import type { PlayerState } from "./index";

const LEVEL = BALANCE.apex.allBuildingsLevel;

function player(levels: Partial<PlayerState["organelles"]>, zone: number): PlayerState {
  const base = createPlayer(7, 0, 1000);
  const all = Object.fromEntries(ORGANELLE_IDS.map((id) => [id, LEVEL]));
  return {
    ...base,
    tier: BALANCE.apex.tier,
    zone,
    organelles: { ...base.organelles, ...all, ...levels },
  };
}

describe("ce qui manque pour l'APEX, avant de toucher le bouton", () => {
  it("nomme les organites sous le niveau, le moins avancé d'abord", () => {
    const state = player({ wall: 12, cilia: 18, receptor: 12 }, ZONE_COUNT - 1);
    expect(apexNeeds(state)).toEqual([
      { organelle: "wall", level: LEVEL },
      { organelle: "receptor", level: LEVEL },
      { organelle: "cilia", level: LEVEL },
    ]);
    // C'est la liste que le refus du moteur donne.
    expect(apexOffer(state).missing).toEqual(apexNeeds(state));
  });

  it("la dit aussi quand la zone retient le joueur, que le refus ne nomme pas encore", () => {
    const state = player({ wall: 12 }, ZONE_COUNT - 2);
    expect(apexOffer(state).blocked).toBe("zoneClosed");
    expect(apexOffer(state).missing).toEqual([]);
    expect(apexNeeds(state)).toEqual([{ organelle: "wall", level: LEVEL }]);
  });

  it("tout au niveau : rien ne manque", () => {
    expect(apexNeeds(player({}, ZONE_COUNT - 1))).toEqual([]);
  });
});
