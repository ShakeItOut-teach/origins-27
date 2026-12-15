import { ZONE_COUNT, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { apexPath } from "./apexRace";

const LEVEL = BALANCE.apex.allBuildingsLevel;

/** La course ouverte, tout en haut des eaux, chaque organite au niveau de l'APEX, puis `patch`. */
function racer(patch: Partial<PlayerState> = {}, levels: Partial<PlayerState["organelles"]> = {}) {
  const base = createPlayer(3, 0, 1000);
  const all = Object.fromEntries(ORGANELLE_IDS.map((id) => [id, LEVEL]));
  return {
    ...base,
    tier: BALANCE.apex.tier,
    zone: ZONE_COUNT - 1,
    ...patch,
    organelles: { ...base.organelles, ...all, ...levels },
  };
}

describe("le chemin de l'APEX : « le 20 sur 20 » (BP-04)", () => {
  it("compte les organites au niveau, sur tous ceux de la cellule", () => {
    expect(apexPath(racer())).toEqual({
      done: ORGANELLE_IDS.length,
      total: ORGANELLE_IDS.length,
      level: LEVEL,
      missing: [],
    });
    const path = apexPath(racer({}, { wall: 9, cilia: LEVEL - 1 }));
    expect(path.done).toBe(ORGANELLE_IDS.length - 2);
    // Le moins avancé d'abord, comme le dit le moteur.
    expect(path.missing).toEqual([
      { organelle: "wall", level: LEVEL },
      { organelle: "cilia", level: LEVEL },
    ]);
  });

  it("garde le chemin quand la zone retient encore le joueur", () => {
    const low = racer({ zone: ZONE_COUNT - 2 }, { wall: 9 });
    expect(apexPath(low).missing).toEqual([{ organelle: "wall", level: LEVEL }]);
  });
});
