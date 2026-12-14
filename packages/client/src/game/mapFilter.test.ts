import { createPlayer, oceanRivals } from "@o27/core";
import { describe, expect, it } from "vitest";
import type { OceanScene } from "../cell/OceanCanvas";
import {
  MAP_LAYERS,
  SHOW_ALL,
  filterScene,
  mapLayers,
  relationLayer,
  rivalLayer,
  shownCount,
  shownDeposits,
  shownFill,
  shownRivals,
  toggleLayer,
} from "./mapFilter";

/** Le filtre de la carte (QV-16) : ce qui se voit, et la cellule du joueur toujours là. */
const organism = (relation: OceanScene["organisms"][number]["relation"]) => ({
  x: 1,
  y: 2,
  hue: 30,
  tone: "reach" as const,
  relation,
});

const scene: OceanScene = {
  camera: { x: 0, y: 0, span: 40 },
  zones: [],
  landRadius: 10,
  organisms: [organism("ally"), organism("enemy"), organism("neutral"), organism(null)],
  deposits: [{ x: 3, y: 3, kind: "debris", fill: 1, reachable: true }],
  predators: [],
  events: [],
  home: { x: 5, y: 5, hue: 200 },
  trails: [{ x: 3, y: 3, reach: 0.5 }],
  richWaters: [],
  move: null,
};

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

  it("un allié est dans « Alliés », tous les autres sont des rivaux", () => {
    expect(relationLayer("ally")).toBe("allies");
    expect(relationLayer("enemy")).toBe("rivals");
    expect(relationLayer("neutral")).toBe("rivals");
    expect(relationLayer(null)).toBe("rivals");
  });
});

describe("la scène filtrée", () => {
  it("tout montré : rien ne change", () => {
    expect(filterScene(scene, SHOW_ALL)).toEqual(scene);
  });

  it("chaque calque éteint retire ce qu'il montre, jamais la cellule du joueur", () => {
    const none = { marches: false, allies: false, rivals: false, deposits: false };
    const empty = filterScene(scene, none);
    expect(empty.organisms).toEqual([]);
    expect(empty.deposits).toEqual([]);
    expect(empty.trails).toEqual([]);
    expect(empty.home).toEqual(scene.home);
    expect(filterScene(scene, { ...SHOW_ALL, rivals: false }).organisms).toEqual([
      organism("ally"),
    ]);
    expect(filterScene(scene, { ...SHOW_ALL, allies: false }).organisms).toHaveLength(3);
  });

  it("les boutons suivent : gisements et rivaux à portée", () => {
    expect(shownDeposits(scene.deposits, { ...SHOW_ALL, deposits: false })).toEqual([]);
    expect(shownDeposits(scene.deposits, SHOW_ALL)).toBe(scene.deposits);
    const T0 = 1_800_000_000_000;
    const state = createPlayer(7, T0, T0 + 20 * 86_400_000);
    const rivals = oceanRivals(state);
    expect(rivals.length).toBeGreaterThan(0);
    expect(rivals.every((rival) => rivalLayer(state, rival) === "rivals")).toBe(true);
    expect(shownRivals(state, rivals, SHOW_ALL)).toEqual(rivals);
    expect(shownRivals(state, rivals, { ...SHOW_ALL, rivals: false })).toEqual([]);
  });
});

describe("ce qu'il reste d'un gisement, sur la carte", () => {
  it("la scène montrée arrondit chaque gisement", () => {
    const deposit = { x: 0, y: 0, kind: "carcass" as const, fill: 0.503, reachable: true };
    expect(filterScene({ ...scene, deposits: [deposit] }, SHOW_ALL).deposits).toEqual([
      { ...deposit, fill: 0.5 },
    ]);
  });

  it("au cinquantième, entre 0 et 1 : ce qui repousse de peu ne change pas la scène", () => {
    expect(shownFill(0.501)).toBe(0.5);
    expect(shownFill(0.509)).toBe(0.5);
    expect(shownFill(0.511)).toBe(0.52);
    expect(shownFill(-0.2)).toBe(0);
    expect(shownFill(1.3)).toBe(1);
  });
});
