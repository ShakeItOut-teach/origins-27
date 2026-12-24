import { partyOf } from "@o27/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CutTrip } from "./cutTrips";
import { troopLook } from "./glyphsTroops";
import { fakeBoards } from "./tripBoards.fixture";
import type { Draw } from "./tripBoards.fixture";
import { SwimPainter } from "./tripPaint";
import type { SwimInk } from "./tripPaint";
import { bakeStamp, POSES, shadeOf, STAMP_PX } from "./tripStamp";
import { army, BEATS, dropLay, momentAt, TALL, tripTo } from "./tripSwim.fixture";
import { swimScene } from "./tripScene";

const INK: SwimInk = {
  line: "line",
  paper: "paper",
  night: "night",
  soft: "soft",
  cell: "cell",
  washes: { prussian: "p", madder: "m", gamboge: "g", verdigris: "v", soft: "s" },
  loads: { sugar: "gold", bricks: "coral", proteins: "green" },
  out: "out",
  back: "back",
};
const LAY = dropLay(4, TALL);
const TARGETS = LAY.ids.filter((id) => id.startsWith("h:")).slice(0, 3);
const PX = Math.ceil(STAMP_PX * 2);

let boards = fakeBoards();

beforeEach(() => {
  boards = fakeBoards();
  for (const [name, stub] of Object.entries(boards.stubs)) vi.stubGlobal(name, stub);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

function paint(trips: readonly CutTrip[], now: number, isStill = false): readonly Draw[] {
  const sea = boards.board("sea");
  const scene = swimScene(trips, LAY.placed, LAY.ground);
  const ways = scene.trips.map(({ road }) => ({ road, before: null, part: 1 }));
  const painter = new SwimPainter(INK, BEATS);
  const shot = { frame: TALL, home: LAY.ground.home, moment: momentAt(now, { isStill }) };
  painter.draw(sea.canvas, scene, ways, shot);
  boards.draws.length = 0;
  painter.draw(sea.canvas, scene, ways, shot);
  return [...boards.draws];
}

const on = (draws: readonly Draw[], board: string, what: string): Draw[] =>
  draws.filter((draw) => draw.board === board && draw.what === what);
const stamped = (draws: readonly Draw[]): number => on(draws, "sea", "drawImage").length;

describe("ce qui se dessine à l'écran", () => {
  it.each([
    [3, 3],
    [45, 5],
    [2400, 12],
  ])("%i cellules envoyées, %i dessinées", (total, shown) => {
    const trips = [tripTo(TARGETS[0] ?? "", { party: army(total) })];
    expect(stamped(paint(trips, 30_000))).toBe(shown);
    expect(stamped(paint(trips, 65_000))).toBe(shown);
  });

  it("trois armées de 2 400 : trente-six cellules au plus, gravées une fois par sorte", () => {
    const trips = TARGETS.map((id) => tripTo(id, { party: army(2400) }));
    const draws = paint(trips, 30_000);
    expect(stamped(draws)).toBe(36);
    expect(new Set(draws.map(({ board }) => board)).size).toBe(2);
  });

  it("une récolte : une bulle, sans aucune silhouette de troupe", () => {
    const draws = paint([tripTo("-4:3", { party: null, load: "sugar" })], 30_000);
    expect(stamped(draws)).toBe(0);
    expect(on(draws, "sea", "quadraticCurveTo")).toHaveLength(22);
  });

  it("le pointillé montre ce qui reste à faire, et se tait au combat", () => {
    const trips = [tripTo(TARGETS[0] ?? "", { party: army(3) })];
    const dots = (now: number): number =>
      on(paint(trips, now, true), "sea", "arc").filter(({ args }) => args[2] === 1.4).length;
    expect(dots(10_000)).toBeGreaterThan(dots(40_000));
    expect(dots(65_000)).toBe(0);
    expect(dots(80_000)).toBeGreaterThan(dots(110_000));
  });

  it("la sortie finie, il ne reste rien", () => {
    expect(stamped(paint([tripTo(TARGETS[0] ?? "")], 130_000))).toBe(0);
  });
});

describe("les toiles de travail", () => {
  const ready = () => {
    const sea = boards.board("sea");
    const scene = swimScene([tripTo(TARGETS[0] ?? "")], LAY.placed, LAY.ground);
    const ways = scene.trips.map(({ road }) => ({ road, before: null, part: 1 }));
    const shot = { frame: TALL, home: LAY.ground.home, moment: momentAt(30_000) };
    return (painter: SwimPainter): readonly Draw[] => {
      boards.draws.length = 0;
      painter.draw(sea.canvas, scene, ways, shot);
      return [...boards.draws];
    };
  };
  const cuts = (draws: readonly Draw[]): number =>
    draws.filter(({ board, what }) => board !== "sea" && what === "stroke").length;

  it("une toile remontée ne regrave rien ; une autre netteté regrave", () => {
    vi.stubGlobal("devicePixelRatio", 1);
    const draw = ready();
    expect(cuts(draw(new SwimPainter(INK, BEATS)))).toBeGreaterThan(0);
    const again = draw(new SwimPainter(INK, BEATS));
    expect(cuts(again)).toBe(0);
    expect(stamped(again)).toBe(5);
    vi.stubGlobal("devicePixelRatio", 2);
    expect(cuts(draw(new SwimPainter(INK, BEATS)))).toBeGreaterThan(0);
  });

  it("une toile de travail refusée : la carte reste, sans gravure", () => {
    vi.stubGlobal("devicePixelRatio", 1.5);
    const draw = ready();
    const createElement = vi.fn(() => ({ getContext: () => null }));
    vi.stubGlobal("document", { createElement });
    const painter = new SwimPainter(INK, BEATS);
    const draws = draw(painter);
    expect(stamped(draws)).toBe(0);
    expect(on(draws, "sea", "arc").length).toBeGreaterThan(10);
    createElement.mockClear();
    expect(on(draw(painter), "sea", "arc").length).toBeGreaterThan(10);
    expect(createElement).not.toHaveBeenCalled();
  });
});

describe("la lumière vient toujours d'en haut à gauche (G-28)", () => {
  it("le corps tourne, son ombre jamais : elle se pose après, droite, sur le corps seul", () => {
    const trips = TARGETS.map((id) => tripTo(id, { party: army(2400) }));
    const draws = paint(trips, 65_000).filter(
      ({ board, what }) => board !== "sea" && what === "drawImage",
    );
    const bodies = draws.filter(({ mode }) => mode === "source-over");
    const shades = draws.filter(({ mode }) => mode === "source-atop");
    expect([bodies.length, shades.length]).toEqual([36, 36]);
    expect(new Set(bodies.map(({ transform }) => transform[1]?.toFixed(1))).size).toBeGreaterThan(
      5,
    );
    for (const { transform } of shades) expect(transform).toEqual([1, 0, 0, 1, 0, 0]);
  });

  it("l'ombre reste sur sa cellule, où que le corps soit tourné", () => {
    const trips = [tripTo(TARGETS[0] ?? "", { party: army(2400) })];
    const shades = paint(trips, 65_000).filter(({ mode }) => mode === "source-atop");
    for (const [slot, { args }] of shades.entries()) {
      const [, x = 0, y = 0] = args.map(Number);
      expect(Math.abs(x - (slot % 6) * PX)).toBeLessThan(PX / 8);
      expect(Math.abs(y - Math.floor(slot / 6) * PX)).toBeLessThan(PX / 8);
    }
  });

  it("les hachures d'une cellule partent du milieu de son corps, dans sa moitié basse", () => {
    for (const id of ["hunter", "armored", "swift", "trilobite", "salp"] as const) {
      const { core, from } = shadeOf(troopLook(id).layers);
      expect(Math.hypot(core.x, core.y)).toBeLessThan(8);
      expect(from).toBeGreaterThan(42);
      expect(from).toBeLessThan(64);
    }
  });
});

describe("chaque morceau bat à son rythme, celui du Centrosome", () => {
  const turned = (draws: readonly Draw[]): number[] =>
    draws
      .filter(({ board, what }) => board !== "sea" && what === "drawImage")
      .map(({ transform: [c = 0, s = 0] }) => Math.atan2(s, c));
  const spun = (now: number, isStill = false): number => {
    const party = partyOf({ volvox: 1 });
    const [body = 0, girls = 0] = turned(
      paint([tripTo(TARGETS[0] ?? "", { party })], now, isStill),
    );
    return (((girls - body) * 180) / Math.PI + 720) % 360;
  };

  it("la Sphère fait un tour en 16 s, sans à-coup", () => {
    const [start, soon, later] = [20_000, 20_100, 21_000].map((now) => spun(now));
    const gone = (to = 0): number =>
      Math.min((to - (start ?? 0) + 360) % 360, 360 - ((to - (start ?? 0) + 360) % 360));
    expect(gone(later)).toBeCloseTo(22.5);
    expect(gone(soon)).toBeCloseTo(2.25);
    expect(spun(20_000, true)).toBeCloseTo(spun(26_000, true));
  });

  it("le bras de la Porteuse bat deux fois quand son corps monte et descend une fois", () => {
    const sharp = bakeStamp("carrier", PX, INK, BEATS);
    expect(sharp?.lasts).toBe(BEATS.drift);
    const arm = boards.draws
      .filter(({ what }) => what === "rotate")
      .map(({ args }) => Number(args[0]));
    expect(arm).toHaveLength(POSES);
    for (let pose = 0; pose < POSES / 2; pose += 1) {
      expect(arm[pose]).toBeCloseTo(arm[pose + POSES / 2] ?? NaN);
    }
    expect(Math.max(...arm)).toBeGreaterThan(0.1);
  });

  it("un corps qui ne se plie pas va au rythme de son morceau", () => {
    expect(bakeStamp("ctenophore", PX, INK, BEATS)?.lasts).toBe(BEATS.stroke);
    expect(bakeStamp("krill", PX, INK, BEATS)?.lasts).toBe(BEATS.beat);
    expect(bakeStamp("tardigrade", PX, INK, BEATS)?.lasts).toBe(BEATS.stroke);
  });
});
