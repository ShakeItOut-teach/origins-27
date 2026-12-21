import { createPlayer, DAY_MS } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { cutTargets, TABLE_LIMITS } from "./cutTargets";
import type { CutTarget } from "./cutTargets";
import {
  MAP_LAYERS,
  SHOW_ALL,
  mapLayers,
  shownCount,
  shownTargets,
  targetLayer,
  toggleLayer,
} from "./mapFilter";

/** Les calques de la carte (QV-16), repris sur la coupe (ADR 0143). */
const SEASON = 1_800_000_000_000;
/** Une partie au jour 5, palier 9, comme cutTargets.test.ts : de vraies cibles du moteur. */
const ocean: PlayerState = {
  ...createPlayer(7, SEASON, SEASON + 5 * DAY_MS, { worldSeed: 27, slot: 4 }),
  tier: 9,
};
const TARGETS = cutTargets(ocean, { prey: true, world: true, predators: true }, TABLE_LIMITS);

/** La première vraie cible de cette sorte (le test échoue si la partie n'en a pas). */
function first(kind: CutTarget["kind"], side?: CutTarget["side"]): CutTarget {
  const found = TARGETS.find(
    (target) => target.kind === kind && (side === undefined || target.side === side),
  );
  if (found === undefined) throw new Error(`pas de cible « ${kind} » dans la partie d'essai`);
  return found;
}

const foe = first("rival", "pve");
/** Un allié : un vrai rival, rangé de notre côté. */
const ally: CutTarget = { ...foe, id: "ally", side: "ally" };
const deposit = first("deposit");
const place = first("place");
const pvp: CutTarget = { ...foe, id: "pvp", side: "pvp" };

describe("les calques de la carte", () => {
  it("tout est montré par défaut ; « Alliés » seulement avec une alliance", () => {
    expect(MAP_LAYERS.every((layer) => SHOW_ALL[layer])).toBe(true);
    expect(mapLayers(false)).toEqual(["marches", "rivals", "deposits"]);
    expect(mapLayers(true)).toEqual(["marches", "allies", "rivals", "deposits"]);
  });

  it("un calque s'éteint puis se rallume ; on compte ceux qui sont montrés", () => {
    const off = toggleLayer(SHOW_ALL, "rivals");
    expect(off.rivals).toBe(false);
    expect(shownCount(off, mapLayers(false))).toBe(2);
    expect(toggleLayer(off, "rivals")).toEqual(SHOW_ALL);
  });

  it("un allié est dans « Alliés », les autres rivaux dans « Rivaux » ; les lieux ne se cachent pas", () => {
    expect(targetLayer(ally)).toBe("allies");
    expect(targetLayer(pvp)).toBe("rivals");
    expect(targetLayer(foe)).toBe("rivals");
    expect(targetLayer(deposit)).toBe("deposits");
    expect(targetLayer(place)).toBeNull();
  });

  it("un calque éteint retire ses cibles, et seulement elles", () => {
    const all = [ally, pvp, deposit, place];
    const ids = shownTargets(all, toggleLayer(SHOW_ALL, "rivals")).map((target) => target.id);
    expect(ids).toEqual(["ally", deposit.id, place.id]);
    expect(shownTargets(all, SHOW_ALL)).toHaveLength(4);
  });
});
