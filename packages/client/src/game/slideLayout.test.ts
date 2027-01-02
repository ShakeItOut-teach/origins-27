import { createRng } from "@o27/core";
import { RETIRED_ORGANELLES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { RING_ORDER } from "../cell/slots";
import {
  DEFAULT_LAYOUT,
  UNIT_MOST,
  discsBeside,
  fieldOf,
  gap,
  isArrow,
  isFree,
  moveTo,
  nearestFree,
  settleLayout,
  slideTouch,
  stepFrom,
  toPlace,
  toPoint,
  zoneDiscs,
} from "./slideLayout";
import type { Disc, Field, Point } from "./slideLayout";
import type { Layout, Movable, Place } from "./slidePlace";

const ALL: readonly Movable[] = RING_ORDER;
const SQUARE = fieldOf(540, 540);
const TALL = fieldOf(360, 560);
const WIDE = fieldOf(1080, 450);
const SHAPES: readonly (readonly [string, Field])[] = [
  ["carrée", SQUARE],
  ["haute", TALL],
  ["large", WIDE],
];
const CELL: readonly Disc[] = [{ x: 0, y: 0, r: 1.3 }];
const GROWN: readonly Disc[] = [{ x: 0, y: 0, r: 1.45 }];
const BIGGEST: readonly Disc[] = [{ x: 0, y: 0, r: 2 }];

function crowded(layout: Readonly<Record<string, Place>>, field: Field, zone = CELL): string[] {
  const points = Object.entries(layout).map(([id, place]) => ({
    id,
    at: toPoint(place, field),
  }));
  const wrong: string[] = [];
  points.forEach(({ id, at }, rank) => {
    if (at.x < 0.499 || at.y < 0.499 || at.x > field.cols - 0.499 || at.y > field.rows - 0.499)
      wrong.push(`${id} hors de la plaque`);
    for (const disc of zoneDiscs(zone, field))
      if (gap(at, disc) < disc.r - 0.01) wrong.push(`${id} sur la cellule`);
    for (const other of points.slice(rank + 1))
      if (gap(at, other.at) < 0.99) wrong.push(`${id} sur ${other.id}`);
  });
  return wrong;
}

const somewhere = (rng: { next: () => number }): Place => ({ x: rng.next(), y: rng.next() });

describe("la plaque, mesurée en organites (ADR 0182)", () => {
  it("un organite fait un sixième du petit côté, quelle que soit la forme", () => {
    expect(SQUARE).toEqual({ cols: 6, rows: 6, unit: 90 });
    expect(TALL.cols).toBe(6);
    expect(TALL.rows).toBeCloseTo(9.33, 2);
    expect(WIDE.rows).toBeCloseTo(6);
    expect(WIDE.cols).toBeCloseTo(14.4);
  });

  it("sur un grand écran, l'organite cesse de grandir : c'est l'eau qui s'étend (ADR 0179)", () => {
    expect(fieldOf(576, 700).unit).toBe(UNIT_MOST);
    expect(fieldOf(768, 768)).toEqual({ cols: 8, rows: 8, unit: UNIT_MOST });
    expect(fieldOf(400, 768).unit).toBeCloseTo(400 / 6);
  });

  it("la même disposition, d'une eau à l'autre : chacun garde sa part, rien ne se touche", () => {
    const waters = [fieldOf(304, 283), fieldOf(359, 370), fieldOf(396, 603), fieldOf(768, 768)];
    const saved: Layout = { ...DEFAULT_LAYOUT, wall: { x: 1, y: 0 }, golgi: { x: 1, y: 1 } };
    for (const field of waters) {
      const shown = settleLayout(ALL, saved, field, CELL);
      expect(shown).toEqual(saved);
      expect(crowded(shown, field)).toEqual([]);
    }
  });

  it("une part devient un point, et revient ; le bord reste le bord sur toute forme", () => {
    for (const [name, field] of SHAPES) {
      expect(toPoint({ x: 0, y: 0 }, field), name).toEqual({ x: 0.5, y: 0.5 });
      const corner = toPoint({ x: 1, y: 1 }, field);
      expect(corner.x, name).toBeCloseTo(field.cols - 0.5);
      expect(corner.y, name).toBeCloseTo(field.rows - 0.5);
      const there = { x: 0.3, y: 0.8 };
      expect(toPlace(toPoint(there, field), field), name).toEqual(there);
    }
  });
});

describe("la disposition d'origine", () => {
  it("quatorze organites sur le tour de la grille, sans coin, rangés par section ; le Spliceosome à gauche du Centrosome", () => {
    const spots = Object.fromEntries(
      ALL.map((id) => [id, [DEFAULT_LAYOUT[id].x * 5, DEFAULT_LAYOUT[id].y * 5]]),
    );
    expect(spots).toEqual({
      receptor: [0, 4],
      golgi: [0, 3],
      vacuole: [0, 2],
      ribosome: [0, 1],
      mitochondrion: [1, 0],
      lysosome: [3, 0],
      plasmid: [4, 0],
      symbiosome: [5, 1],
      wall: [5, 2],
      junctions: [5, 4],
      cilia: [4, 5],
      reticulum: [3, 5],
      nursery: [2, 5],
      spliceosome: [1, 5],
    });
  });

  it("production, héros, troupes : trois groupes d'un seul tenant, un vide entre deux (ADR 0290)", () => {
    const sections: readonly (readonly Movable[])[] = [
      ["vacuole", "ribosome", "mitochondrion"],
      ["plasmid", "symbiosome", "wall"],
      ["cilia", "reticulum", "nursery", "spliceosome", "receptor"],
    ];
    const open = ALL.filter((id) => !RETIRED_ORGANELLES.includes(id));
    expect(sections.flat().sort()).toEqual([...open].sort());
    const far = (one: Movable, other: Movable): number =>
      gap(toPoint(DEFAULT_LAYOUT[one], SQUARE), toPoint(DEFAULT_LAYOUT[other], SQUARE));
    for (const section of sections) {
      const others = open.filter((id) => !section.includes(id));
      for (const [rank, id] of section.entries()) {
        const next = section[rank + 1];
        if (next !== undefined) expect(far(id, next), `${id} et ${next}`).toBeLessThan(1.5);
        for (const other of others)
          expect(far(id, other), `${id} et ${other}`).toBeGreaterThan(1.9);
      }
    }
  });

  it("un seul organite déplacé : tous ceux qu'il voyait gardent leur place, seul un nouveau prend la neuve (ADR 0290)", () => {
    const before: Layout = { mitochondrion: { x: 0.2, y: 0 }, ribosome: { x: 0.8, y: 1 } };
    const seen = settleLayout(["mitochondrion", "ribosome"], before, SQUARE, CELL);
    const kept = moveTo(before, seen, "mitochondrion", { x: 0.5, y: 0 });
    const later = settleLayout(["mitochondrion", "ribosome", "nursery"], kept, SQUARE, CELL);
    expect(later.mitochondrion).toEqual({ x: 0.5, y: 0 });
    expect(later.ribosome).toEqual({ x: 0.8, y: 1 });
    expect(later.nursery).toEqual(DEFAULT_LAYOUT.nursery);
  });

  it("sans rien de gardé, elle se montre telle quelle, même autour de la plus grande cellule", () => {
    for (const [name, field] of SHAPES) {
      const shown = settleLayout(ALL, {}, field, BIGGEST);
      expect(shown, name).toEqual(DEFAULT_LAYOUT);
      expect(crowded(shown, field, BIGGEST), name).toEqual([]);
    }
  });
});

describe("le point libre le plus proche", () => {
  const discs = zoneDiscs(CELL, SQUARE);

  it("un point libre reste où il est", () => {
    expect(nearestFree({ x: 1.23, y: 0.77 }, SQUARE, discs)).toEqual({ x: 1.23, y: 0.77 });
  });

  it("sur la cellule, il glisse à son bord, tout droit", () => {
    const at = nearestFree({ x: 3.4, y: 3 }, SQUARE, discs);
    expect(at?.x).toBeCloseTo(3 + 1.8, 2);
    expect(at?.y).toBeCloseTo(3, 2);
  });

  it("au centre exact de la cellule, il ressort quand même, à la même distance", () => {
    const at = nearestFree({ x: 3, y: 3 }, SQUARE, discs);
    expect(at === null ? 0 : gap(at, { x: 3, y: 3 })).toBeCloseTo(1.8, 2);
  });

  it("hors de la plaque, il revient au bord ou au coin", () => {
    expect(nearestFree({ x: -4, y: 2 }, SQUARE, discs)).toEqual({ x: 0.5, y: 2 });
    expect(nearestFree({ x: 9, y: 9 }, SQUARE, discs)).toEqual({ x: 5.5, y: 5.5 });
  });

  it("jamais plus loin que ce qu'un balayage serré de toute la plaque trouve", () => {
    const rng = createRng(182);
    for (let round = 0; round < 60; round++) {
      const others = Array.from({ length: 9 }, () => ({
        x: 0.5 + rng.next() * 5,
        y: 0.5 + rng.next() * 5,
        r: 1,
      }));
      const all = [...discs, ...others];
      const wanted = { x: 0.5 + rng.next() * 5, y: 0.5 + rng.next() * 5 };
      const found = nearestFree(wanted, SQUARE, all);
      let swept = Infinity;
      for (let x = 0.5; x <= 5.5; x += 0.05)
        for (let y = 0.5; y <= 5.5; y += 0.05)
          if (all.every((disc) => gap(disc, { x, y }) >= disc.r))
            swept = Math.min(swept, gap(wanted, { x, y }));
      if (found === null) {
        expect(swept).toBe(Infinity);
        continue;
      }
      expect(isFree(found, SQUARE, all)).toBe(true);
      expect(gap(found, wanted)).toBeLessThanOrEqual(swept + 0.01);
    }
  });

  it("une plaque pleine n'a pas de point libre", () => {
    expect(nearestFree({ x: 1, y: 1 }, SQUARE, [{ x: 3, y: 3, r: 9 }])).toBeNull();
  });
});

describe("la disposition montrée", () => {
  it("une place gardée et libre se montre au même endroit, au point près", () => {
    const saved: Layout = { wall: { x: 0.0321, y: 0.4777 } };
    expect(settleLayout(["wall"], saved, SQUARE, CELL).wall).toEqual(saved.wall);
  });

  it("posés au hasard, dans toute forme : ni sur la cellule, ni l'un sur l'autre, ni dehors", () => {
    const rng = createRng(7);
    for (let round = 0; round < 150; round++) {
      const saved = Object.fromEntries(ALL.map((id) => [id, somewhere(rng)])) as Layout;
      for (const [name, field] of SHAPES)
        expect(crowded(settleLayout(ALL, saved, field, CELL), field), name).toEqual([]);
    }
  });

  it("le dernier posé garde sa place ; celui qu'il gêne s'écarte, sans que son choix soit réécrit", () => {
    const here = { x: 0, y: 0.5 };
    const saved: Layout = { wall: here, cilia: here };
    const shown = settleLayout(["cilia", "wall"], saved, SQUARE, CELL);
    expect(shown.cilia).toEqual(here);
    expect(shown.wall).not.toEqual(here);
    expect(saved.wall).toEqual(here);
  });

  it("un organite neuf dont la place est prise se pose juste à côté", () => {
    const shown = settleLayout(["cilia", "wall"], { wall: DEFAULT_LAYOUT.cilia }, SQUARE, CELL);
    const step = gap(toPoint(shown.cilia, SQUARE), toPoint(DEFAULT_LAYOUT.cilia, SQUARE));
    expect(step).toBeCloseTo(1, 1);
  });

  it("une plaque arrangée au point de ne plus laisser de place en retrouve une : peu d'organites s'écartent", () => {
    const full = [
      [0.7054, 1],
      [0.0753, 0.1403],
      [0.3891, 0.9986],
      [0.9524, 0.1825],
      [1, 0.8842],
      [0.7103, 0.0244],
      [0.1398, 0.9851],
      [0.0012, 0.4413],
      [1, 0.5184],
      [0, 0.6882],
      [0.3878, 0.0056],
    ] as const;
    const ids = ALL.slice(0, 12);
    const saved = Object.fromEntries(full.map(([x, y], rank) => [ids[rank], { x, y }])) as Layout;
    const others = Object.values(saved).map((place) => ({ ...toPoint(place, SQUARE), r: 1 }));
    const discs = [...zoneDiscs(BIGGEST, SQUARE), ...others];
    expect(nearestFree({ x: 1, y: 1 }, SQUARE, discs)).toBeNull();
    const shown = settleLayout(ids, saved, SQUARE, BIGGEST);
    expect(crowded(shown, SQUARE, BIGGEST)).toEqual([]);
    const moved = ids.filter((id) => {
      const wanted = saved[id];
      return (
        wanted !== undefined && gap(toPoint(shown[id], SQUARE), toPoint(wanted, SQUARE)) > 0.05
      );
    });
    expect(moved.length).toBeLessThanOrEqual(3);
  });

  it("une plaque trop petite pour tous : la disposition d'origine, sans rien casser", () => {
    const huge: readonly Disc[] = [{ x: 0, y: 0, r: 9 }];
    expect(settleLayout(ALL, { wall: { x: 0.5, y: 0 } }, SQUARE, huge)).toEqual(DEFAULT_LAYOUT);
  });
});

describe("poser un organite", () => {
  it("les choix d'avant restent, les places montrées se gardent, le dernier posé passe en dernier", () => {
    const kept: Layout = { golgi: { x: 0.2, y: 0.2 }, wall: { x: 0.9, y: 0 } };
    const shown = settleLayout(["cilia", "wall", "golgi"], kept, SQUARE, CELL);
    const next = moveTo(kept, shown, "golgi", { x: 0.1, y: 1 });
    expect(next.wall).toEqual({ x: 0.9, y: 0 });
    expect(next.cilia).toEqual(shown.cilia);
    expect(next.golgi).toEqual({ x: 0.1, y: 1 });
    expect(Object.keys(next).at(-1)).toBe("golgi");
  });
});

describe("poser un organite ne déplace pas les autres (ADR 0182)", () => {
  const shiftsAfter = (
    before: Layout,
    id: Movable,
    wanted: Point,
    field: Field,
    zone: readonly Disc[],
  ): number[] => {
    const seen = settleLayout(ALL, before, field, zone);
    const at = nearestFree(wanted, field, discsBeside(seen, id, field, zone));
    if (at === null) throw new Error("aucune place libre");
    const after = settleLayout(ALL, moveTo(before, seen, id, toPlace(at, field)), field, zone);
    return ALL.filter((one) => one !== id).map((one) =>
      gap(toPoint(seen[one], field), toPoint(after[one], field)),
    );
  };
  const most = (shifts: readonly number[]): number => Math.max(...shifts);

  it("la cellule a grandi et des organites se sont écartés : la pose suivante les laisse où ils sont", () => {
    const before: Layout = {
      receptor: { x: 1, y: 0.6 },
      junctions: { x: 0.8175, y: 0.518 },
      lysosome: { x: 0.8585, y: 0.7415 },
    };
    const wanted = toPoint({ x: 0.8, y: 0.9 }, SQUARE);
    expect(most(shiftsAfter(before, "lysosome", wanted, SQUARE, GROWN))).toBeLessThan(0.05);
  });

  it("d'une plaque large à une carrée : la pose suivante laisse les autres où ils sont", () => {
    const rng = createRng(5);
    for (let round = 0; round < 60; round++) {
      const loose = Object.fromEntries(ALL.map((id) => [id, somewhere(rng)])) as Layout;
      const before = settleLayout(ALL, loose, WIDE, CELL);
      const wanted = toPoint(somewhere(rng), SQUARE);
      const id = ALL[rng.int(ALL.length)] ?? "cilia";
      expect(most(shiftsAfter(before, id, wanted, SQUARE, CELL)), id).toBeLessThan(0.05);
    }
  });

  it("une pose très serrée ne fait sauter aucun voisin, malgré l'arrondi de la place gardée", () => {
    const rng = createRng(1);
    let worst = 0;
    for (let round = 0; round < 400; round++) {
      const loose = Object.fromEntries(ALL.map((id) => [id, somewhere(rng)])) as Layout;
      const before = settleLayout(ALL, loose, SQUARE, CELL);
      const id = ALL[rng.int(ALL.length)] ?? "cilia";
      const beside = toPoint(before[ALL[rng.int(ALL.length)] ?? "cilia"], SQUARE);
      const turn = rng.next() * 2 * Math.PI;
      const wanted = {
        x: beside.x + 0.99801 * Math.cos(turn),
        y: beside.y + 0.99801 * Math.sin(turn),
      };
      worst = Math.max(worst, most(shiftsAfter(before, id, wanted, SQUARE, CELL)));
    }
    expect(worst).toBeLessThan(0.05);
  });
});

describe("au clavier, un petit pas dans le vrai sens (G-19)", () => {
  const free: readonly Disc[] = [];
  const press = (key: string, held: "altKey" | "ctrlKey" | "metaKey" | null = null) => ({
    key,
    altKey: held === "altKey",
    ctrlKey: held === "ctrlKey",
    metaKey: held === "metaKey",
  });

  it("les quatre flèches le déplacent, et aucune autre touche", () => {
    for (const key of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"])
      expect(isArrow(press(key)), key).toBe(true);
    for (const key of ["Enter", "Tab", "Escape", "toString"])
      expect(isArrow(press(key)), key).toBe(false);
  });

  it("une flèche avec Alt, Ctrl ou Cmd reste au navigateur", () => {
    for (const held of ["altKey", "ctrlKey", "metaKey"] as const)
      expect(isArrow(press("ArrowLeft", held)), held).toBe(false);
  });

  it("chaque flèche va de son côté, d'un quart d'organite", () => {
    const at = { x: 2, y: 1 };
    expect(stepFrom("ArrowLeft", at, SQUARE, free)).toEqual({ x: 1.75, y: 1 });
    expect(stepFrom("ArrowRight", at, SQUARE, free)).toEqual({ x: 2.25, y: 1 });
    expect(stepFrom("ArrowUp", at, SQUARE, free)).toEqual({ x: 2, y: 0.75 });
    expect(stepFrom("ArrowDown", at, SQUARE, free)).toEqual({ x: 2, y: 1.25 });
    expect(stepFrom("Enter", at, SQUARE, free)).toBeNull();
  });

  it("au bord, il s'arrête au bord, puis ne bouge plus", () => {
    expect(stepFrom("ArrowLeft", { x: 0.6, y: 1 }, SQUARE, free)).toEqual({ x: 0.5, y: 1 });
    expect(stepFrom("ArrowLeft", { x: 0.5, y: 1 }, SQUARE, free)).toBeNull();
  });

  it("un voisin ou la cellule sur le chemin : il passe derrière, sans dévier", () => {
    const at = stepFrom("ArrowRight", { x: 1.2, y: 3 }, SQUARE, zoneDiscs(CELL, SQUARE));
    expect(at?.y).toBe(3);
    expect(at?.x).toBeGreaterThanOrEqual(4.79);
  });

  it("rien de libre de ce côté : il reste où il est", () => {
    expect(stepFrom("ArrowRight", { x: 1, y: 1 }, SQUARE, [{ x: 4, y: 1, r: 9 }])).toBeNull();
  });
});

describe("toucher un organite (ADR 0150)", () => {
  it("l'organite touché s'ouvre ; pendant le réglage des couleurs, il est choisi puis lâché", () => {
    expect(slideTouch(false, null, "cilia")).toEqual({ kind: "open", id: "cilia" });
    expect(slideTouch(false, "cilia", "cilia")).toEqual({ kind: "open", id: "cilia" });
    expect(slideTouch(true, null, "cilia")).toEqual({ kind: "choose", id: "cilia" });
    expect(slideTouch(true, "vacuole", "cilia")).toEqual({ kind: "choose", id: "cilia" });
    expect(slideTouch(true, "cilia", "cilia")).toEqual({ kind: "choose", id: null });
  });
});
