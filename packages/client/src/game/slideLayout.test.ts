import { describe, expect, it } from "vitest";
import { RING_ORDER } from "../cell/slots";
import {
  DEFAULT_LAYOUT,
  SLIDE_SIZE,
  SPOTS,
  arrowSpot,
  freeSpots,
  nearestSpot,
  placeOn,
  settleLayout,
  slideTouch,
  stepSpot,
} from "./slideLayout";
import type { Movable } from "./slideLayout";

const ALL: readonly Movable[] = RING_ORDER;

/** Aucune case ne porte deux organites. */
function distinct(layout: Readonly<Record<string, number>>): boolean {
  const spots = Object.values(layout);
  return new Set(spots).size === spots.length;
}

describe("la grille de la lame (ADR 0134)", () => {
  it("20 cases autour de la cellule, jamais sur elle (les 4 × 4 du milieu)", () => {
    expect(SPOTS).toHaveLength(20);
    for (const spot of SPOTS) {
      const inside = (n: number) => n >= 1 && n <= SLIDE_SIZE - 2;
      expect(inside(spot.col) && inside(spot.row)).toBe(false);
    }
    expect(new Set(SPOTS.map((spot) => `${String(spot.col)},${String(spot.row)}`)).size).toBe(20);
  });

  it("à l'origine, chaque organite a sa case, deux organites jamais la même", () => {
    expect(Object.keys(DEFAULT_LAYOUT).sort()).toEqual([...ALL].sort());
    expect(distinct(DEFAULT_LAYOUT)).toBe(true);
  });
});

describe("la disposition gardée", () => {
  it("rien de gardé : la place d'origine", () => {
    expect(settleLayout(ALL, {})).toEqual(DEFAULT_LAYOUT);
  });

  it("une place gardée et libre est rendue telle quelle", () => {
    const free = freeSpots(DEFAULT_LAYOUT)[0] ?? -1;
    expect(settleLayout(ALL, { wall: free }).wall).toBe(free);
  });

  it("une valeur abîmée, hors de la grille ou en double ne casse rien et ne superpose rien", () => {
    const broken = {
      wall: 99,
      cilia: -1,
      vacuole: 2.5,
      receptor: 3,
      junctions: 3,
    } as unknown as Record<Movable, number>;
    const layout = settleLayout(ALL, broken);
    expect(distinct(layout)).toBe(true);
    for (const spot of Object.values(layout)) expect(spot).toBeGreaterThanOrEqual(0);
    expect(layout.receptor).toBe(3);
    expect(layout.junctions).not.toBe(3);
  });

  it("un organite nouveau dont la place est prise se pose à la case libre la plus proche", () => {
    const some = ALL.slice(0, 5);
    const taken = DEFAULT_LAYOUT[ALL[6] ?? "wall"];
    const layout = settleLayout([...some, ALL[6] ?? "wall"], { [some[0] ?? "wall"]: taken });
    expect(distinct(layout)).toBe(true);
    expect(Object.keys(layout)).toHaveLength(6);
  });
});

describe("arranger la lame", () => {
  it("poser sur une case libre : l'organite y va, les autres ne bougent pas", () => {
    const free = freeSpots(DEFAULT_LAYOUT)[0] ?? 0;
    const next = placeOn(DEFAULT_LAYOUT, "wall", free);
    expect(next.wall).toBe(free);
    expect(next.cilia).toBe(DEFAULT_LAYOUT.cilia);
    expect(distinct(next)).toBe(true);
  });

  it("poser sur une case prise : les deux organites échangent leurs places", () => {
    const next = placeOn(DEFAULT_LAYOUT, "wall", DEFAULT_LAYOUT.cilia);
    expect(next.wall).toBe(DEFAULT_LAYOUT.cilia);
    expect(next.cilia).toBe(DEFAULT_LAYOUT.wall);
    expect(distinct(next)).toBe(true);
  });

  it("une case hors de la grille ne change rien", () => {
    expect(placeOn(DEFAULT_LAYOUT, "wall", 40)).toEqual(DEFAULT_LAYOUT);
  });

  it("le doigt lâché s'aimante à la case la plus proche, jamais sur la cellule", () => {
    expect(SPOTS[nearestSpot(0.4, 0.6)]).toEqual({ col: 0, row: 0 });
    expect(SPOTS[nearestSpot(5.5, 3.2)]).toEqual({ col: 5, row: 3 });
    // Au milieu de la cellule, il ressort par le bord le plus proche.
    const middle = SPOTS[nearestSpot(1.6, 3)];
    expect(middle?.col).toBe(0);
  });

  it("au clavier, on passe d'une case à la voisine, en faisant le tour", () => {
    expect(stepSpot(0, -1)).toBe(19);
    expect(stepSpot(19, 1)).toBe(0);
    expect(stepSpot(4, 1)).toBe(5);
  });

  it("les cases libres sont celles qu'aucun organite ne porte", () => {
    expect(freeSpots(DEFAULT_LAYOUT)).toHaveLength(20 - ALL.length);
  });
});

describe("toucher et flèches sur la lame (ADR 0134, G-19)", () => {
  it("hors du mode Arranger, l'organite touché s'ouvre ; en mode Arranger, il est choisi puis lâché", () => {
    expect(slideTouch(false, null, "cilia")).toEqual({ kind: "open", id: "cilia" });
    expect(slideTouch(false, "cilia", "cilia")).toEqual({ kind: "open", id: "cilia" });
    expect(slideTouch(true, null, "cilia")).toEqual({ kind: "choose", id: "cilia" });
    expect(slideTouch(true, "vacuole", "cilia")).toEqual({ kind: "choose", id: "cilia" });
    expect(slideTouch(true, "cilia", "cilia")).toEqual({ kind: "choose", id: null });
  });

  it("les flèches déplacent l'organite choisi d'une case, en mode Arranger seulement", () => {
    const layout = DEFAULT_LAYOUT;
    const at = layout.cilia;
    expect(arrowSpot("ArrowRight", true, "cilia", "cilia", layout)).toBe(stepSpot(at, 1));
    expect(arrowSpot("ArrowDown", true, "cilia", "cilia", layout)).toBe(stepSpot(at, 1));
    expect(arrowSpot("ArrowLeft", true, "cilia", "cilia", layout)).toBe(stepSpot(at, -1));
    expect(arrowSpot("ArrowUp", true, "cilia", "cilia", layout)).toBe(stepSpot(at, -1));
    expect(arrowSpot("Enter", true, "cilia", "cilia", layout)).toBeNull();
    expect(arrowSpot("ArrowRight", false, "cilia", "cilia", layout)).toBeNull();
    expect(arrowSpot("ArrowRight", true, "vacuole", "cilia", layout)).toBeNull();
    expect(arrowSpot("ArrowRight", true, null, "cilia", layout)).toBeNull();
  });
});
