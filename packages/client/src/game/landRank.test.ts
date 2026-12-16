/**
 * Le rang de la terre ferme vu par l'écran (ADR 0115, décision 6) : un APEX monte chaque organite
 * au rang 21 ; sous la mer, au rang 20, le refus dit le chemin ; la Vacuole 21 double la réserve.
 */
import { DAY_MS, capacity, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { countGesturesOn, pendingGestures } from "./gestures";
import { APEX_RACE_PLACE, followApexRace, isLandRank, landStorage, topRankNote } from "./landRank";
import type { Place } from "./tabs";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 25 * DAY_MS;
const TOP = BALANCE.higherRanks.maxLevel;

function player(where: "sea" | "leaving" | "land", tier = BALANCE.apex.tier): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const organelles = { ...base.organelles };
  for (const id of ORGANELLE_IDS) organelles[id] = TOP;
  const apex =
    where === "land"
      ? { endsAt: NOW - DAY_MS, place: 3 }
      : where === "leaving"
        ? { endsAt: NOW + DAY_MS, place: 0 }
        : null;
  return { ...base, tier, organelles, apex };
}

const at = (state: PlayerState, id: OrganelleId, level: number): PlayerState => ({
  ...state,
  organelles: { ...state.organelles, [id]: level },
});

describe("le rang de la terre ferme", () => {
  it("est le rang de plus d'un APEX ; les rangs de la mer n'en sont pas", () => {
    const land = player("land");
    expect(isLandRank(land, "mitochondrion", TOP + 1)).toBe(true);
    expect(isLandRank(land, "vacuole", TOP)).toBe(false);
    expect(isLandRank(player("sea"), "mitochondrion", TOP + 1)).toBe(false);
  });

  it("sous la mer, au plus haut rang, le refus dit le chemin : sortir des eaux", () => {
    expect(topRankNote(player("sea"), "ribosome")).toEqual({ kind: "needsLand", level: TOP + 1 });
    // Pendant la sortie des eaux, la lignée est encore sous la mer.
    expect(topRankNote(player("leaving"), "ribosome")).toEqual({
      kind: "needsLand",
      level: TOP + 1,
    });
  });

  it("avant la course à l'APEX, l'APEX n'existe pas à l'écran : le plus haut niveau, sans plus", () => {
    const early = player("sea", BALANCE.apex.tier - 1);
    expect(topRankNote(early, "ribosome")).toEqual({ kind: "maxed" });
  });

  it("au rang 21, l'APEX est au plus haut", () => {
    expect(topRankNote(at(player("land"), "ribosome", TOP + 1), "ribosome")).toEqual({
      kind: "maxed",
    });
  });

  it("la Vacuole 21 double la réserve, et le dit avant l'achat", () => {
    const land = player("land");
    const storage = landStorage(land, "vacuole", TOP + 1);
    expect(storage.length).toBeGreaterThan(0);
    for (const row of storage) {
      expect(row.now).toBe(capacity(land, row.resource));
      expect(row.next).toBe(capacity(at(land, "vacuole", TOP + 1), row.resource));
      // Deux fois plus, à l'arrondi près des bonus de réserve.
      expect(Math.abs(row.next - 2 * row.now)).toBeLessThanOrEqual(row.now / 1000);
    }
    // Un autre organite, ou un rang de la mer : rien à dire de la réserve.
    expect(landStorage(land, "ribosome", TOP + 1)).toEqual([]);
    expect(landStorage(at(land, "vacuole", TOP - 1), "vacuole", TOP)).toEqual([]);
  });
});

describe("le lien vers la course à l'APEX est compté (règle C-17)", () => {
  it("compte `landRankLink`, puis mène à la course à l'APEX", () => {
    const items = new Map<string, string>();
    const shelf = {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => {
        items.set(key, value);
      },
    };
    countGesturesOn(shelf);
    const went: Place[] = [];
    followApexRace((place) => went.push(place));
    expect(went).toEqual([APEX_RACE_PLACE]);
    expect(pendingGestures(shelf)).toEqual({ landRankLink: 1 });
  });
});
