import { describe, expect, it } from "vitest";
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
const base = { art: "", durationMs: 1, restingMs: 0 };
const rival = (id: string, side: CutTarget["side"]) =>
  ({ ...base, id, side, kind: "rival", rival: {} }) as unknown as CutTarget;
const deposit = {
  ...base,
  id: "d",
  side: "pve",
  kind: "deposit",
  deposit: {},
} as unknown as CutTarget;
const place = { ...base, id: "p", side: "pve", kind: "place", place: {} } as unknown as CutTarget;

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
    expect(targetLayer(rival("a", "ally"))).toBe("allies");
    expect(targetLayer(rival("b", "pvp"))).toBe("rivals");
    expect(targetLayer(rival("c", "pve"))).toBe("rivals");
    expect(targetLayer(deposit)).toBe("deposits");
    expect(targetLayer(place)).toBeNull();
  });

  it("un calque éteint retire ses cibles, et seulement elles", () => {
    const all = [rival("a", "ally"), rival("b", "pvp"), deposit, place];
    const ids = shownTargets(all, toggleLayer(SHOW_ALL, "rivals")).map((target) => target.id);
    expect(ids).toEqual(["a", "d", "p"]);
    expect(shownTargets(all, SHOW_ALL)).toHaveLength(4);
  });
});
