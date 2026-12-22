import { describe, expect, it } from "vitest";
import { RING_ORDER } from "../cell/slots";
import {
  CORE_CROWDING,
  DEFAULT_LAYOUT,
  SLIDE_SIZE,
  SPOTS,
  arrowSpot,
  coreJoins,
  edgeAt,
  joinsAt,
  placedSpots,
  queuedSpots,
  sameSpot,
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

/** Les cases qu'aucun organite ne porte. */
const freeSpots = (layout: Readonly<Record<Movable, number>>): number[] => {
  const taken = new Set(Object.values(layout));
  return SPOTS.map((_, index) => index).filter((index) => !taken.has(index));
};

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
});

describe("toucher et flèches sur la lame (ADR 0150, G-19)", () => {
  it("l'organite touché s'ouvre ; pendant le réglage des couleurs, il est choisi puis lâché", () => {
    expect(slideTouch(false, null, "cilia")).toEqual({ kind: "open", id: "cilia" });
    expect(slideTouch(false, "cilia", "cilia")).toEqual({ kind: "open", id: "cilia" });
    expect(slideTouch(true, null, "cilia")).toEqual({ kind: "choose", id: "cilia" });
    expect(slideTouch(true, "vacuole", "cilia")).toEqual({ kind: "choose", id: "cilia" });
    expect(slideTouch(true, "cilia", "cilia")).toEqual({ kind: "choose", id: null });
  });

  it("les flèches déplacent l'organite qui a le focus d'une case, sans mode à ouvrir, dès son palier", () => {
    const layout = DEFAULT_LAYOUT;
    const at = layout.cilia;
    expect(arrowSpot("ArrowRight", true, "cilia", layout)).toBe(stepSpot(at, 1));
    expect(arrowSpot("ArrowDown", true, "cilia", layout)).toBe(stepSpot(at, 1));
    expect(arrowSpot("ArrowLeft", true, "cilia", layout)).toBe(stepSpot(at, -1));
    expect(arrowSpot("ArrowUp", true, "cilia", layout)).toBe(stepSpot(at, -1));
    expect(arrowSpot("Enter", true, "cilia", layout)).toBeNull();
    // Avant son palier, les flèches ne déplacent rien.
    expect(arrowSpot("ArrowRight", false, "cilia", layout)).toBeNull();
  });
});

/*
 * La pastille d'un chantier, minuteur et file réunis (ADR 0152, décision 15) : où elle se sépare,
 * où elle s'aligne au bord, et la place de celle du Noyau, à partir de la disposition et des files.
 */
describe("la pastille réunie sur la lame (ADR 0152, décision 15)", () => {
  const last = SLIDE_SIZE - 1;
  const index = (col: number, row: number): number =>
    SPOTS.findIndex((spot) => spot.col === col && spot.row === row);
  const at = (col: number, row: number) => ({ col, row });

  it("deux cases sont la même seulement si colonne et rangée le sont", () => {
    expect(sameSpot(at(1, 0), at(1, 0))).toBe(true);
    expect(sameSpot(at(1, 0), at(0, 1))).toBe(false);
    expect(sameSpot(at(1, 0), at(1, 5))).toBe(false);
  });

  it("les cases en file : celles des organites dont d'autres chantiers attendent, une fois", () => {
    const layout = { mitochondrion: index(1, 0), ribosome: index(0, 1), wall: index(last, 2) };
    const slots = [
      { id: "mitochondrion", queued: 0 },
      { id: "ribosome", queued: 2 },
      { id: "wall", queued: 1 },
    ] as const;
    expect(queuedSpots(slots, layout)).toEqual([at(0, 1), at(last, 2)]);
    expect(placedSpots(["mitochondrion", "wall"], layout)).toEqual([at(1, 0), at(last, 2)]);
    // Un organite sans case ne compte pas.
    expect(placedSpots(["vacuole"], layout)).toEqual([]);
  });

  it("elle se sépare seulement pour la file d'un voisin qui attend là où elle se poserait", () => {
    const top = at(1, 0);
    // Sous la rangée du haut, la case de la colonne de côté juste dessous.
    expect(joinsAt(top, [])).toBe(true);
    expect(joinsAt(top, [at(0, 1)])).toBe(false);
    // Une file ailleurs ne la sépare pas.
    expect(joinsAt(top, [at(last, 1), at(2, 0)])).toBe(true);
    // Au-dessus de la rangée du bas : la case au-dessus du coin, et le coin.
    expect(joinsAt(at(1, last), [at(0, last - 1)])).toBe(false);
    expect(joinsAt(at(1, last), [at(0, last)])).toBe(false);
    expect(joinsAt(at(2, last), [at(last, last)])).toBe(true);
  });

  it("au bout d'une rangée, elle s'aligne sur le bord seulement si la case de côté qui la borde est occupée", () => {
    expect(edgeAt(at(1, 0), [at(0, 1)])).toBe(true);
    expect(edgeAt(at(1, 0), [])).toBe(false);
    expect(edgeAt(at(last - 1, last), [at(last, last - 1)])).toBe(true);
    expect(edgeAt(at(last - 1, last), [at(0, last - 1)])).toBe(false);
    // Ailleurs qu'au bout d'une rangée, jamais.
    expect(edgeAt(at(2, 0), [at(0, 1), at(1, 0), at(3, 0)])).toBe(false);
  });

  it("celle du Noyau se sépare pour la file de la dernière case d'une colonne de côté ou d'un coin du bas", () => {
    expect(coreJoins([])).toBe(true);
    for (const near of CORE_CROWDING) expect(coreJoins([near]), JSON.stringify(near)).toBe(false);
    expect(coreJoins([at(0, 1), at(2, 0), at(2, last)])).toBe(true);
  });
});
