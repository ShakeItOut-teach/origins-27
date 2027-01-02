import { ORGANELLE_IDS, RETIRED_ORGANELLES } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LivingPose } from "../cell/livingPaint";
import { LIVING_BOARD, LIVING_FRAGMENT, LIVING_IDS, LIVING_VERTEX } from "../cell/livingShader";
import { takeCrashes } from "./crash";
import { startLiving, WASH_STRENGTH } from "./livingSlide";
import type { LivingSlide } from "./livingSlide";
import { readSheet, ruleOf } from "./tokenSheet.fixture";

interface FakeCanvas extends EventTarget {
  readonly dataset: { living: string; on?: string };
  readonly image: EventTarget & { complete: boolean; naturalWidth: number; width: number };
  width: number;
  height: number;
  wash: string;
}

const painted: { ids: OrganelleId[]; forces: number[]; seconds: number; tints: number[] }[] = [];
let lose: () => void = () => undefined;
const loaded: OrganelleId[] = [];
const stopped = vi.fn();
const painter = {
  load: (id: OrganelleId) => loaded.push(id),
  paint: (poses: readonly LivingPose[], seconds: number) => {
    const shown = poses.filter((one) => one.isReady && one.isSeen);
    painted.push({
      ids: shown.map(({ id }) => id),
      forces: shown.map(({ force }) => force),
      tints: shown.map(({ tint }) => tint[3]),
      seconds,
    });
  },
  stop: stopped,
};
const make = vi.fn((onLost: () => void): typeof painter | null => {
  lose = onLost;
  return painter;
});

const page = Object.assign(new EventTarget(), {
  hidden: false,
  body: {},
  documentElement: {},
  covered: false,
  querySelector(): object | null {
    return this.covered ? {} : null;
  },
});
let frames: ((now: number) => void)[] = [];
let see: (canvas: FakeCanvas, seen: boolean) => void = () => undefined;
let mutate: () => void = () => undefined;
const unwatched = vi.fn();
let started: LivingSlide[] = [];
let canvases: FakeCanvas[] = [];
let clock = 0;

function board(id: string, complete = true): FakeCanvas {
  const image = Object.assign(new EventTarget(), {
    complete,
    naturalWidth: complete ? 192 : 0,
    width: 92,
  });
  const context = { fillStyle: "" };
  return Object.assign(new EventTarget(), {
    dataset: { living: id },
    wash: "",
    width: 300,
    height: 150,
    image,
    parentElement: { querySelector: () => image },
    getContext: () => context,
  });
}

const plate = { querySelectorAll: () => canvases } as unknown as HTMLElement;

function run(ms: number, step = 1000 / 60): void {
  for (const end = clock + ms; clock < end; clock += step) {
    const due = frames;
    frames = [];
    for (const frame of due) frame(clock);
  }
}

function start() {
  const slide = startLiving(plate, make);
  started.push(slide);
  slide.set(true);
  for (const canvas of canvases) see(canvas, true);
  return slide;
}

const on = (canvas: FakeCanvas | undefined): boolean => canvas?.dataset.on !== undefined;

beforeEach(() => {
  painted.length = 0;
  loaded.length = 0;
  frames = [];
  clock = 1000;
  canvases = [board("mitochondrion"), board("cilia")];
  Object.assign(page, { hidden: false, covered: false });
  vi.stubGlobal("document", page);
  vi.stubGlobal("devicePixelRatio", 2);
  vi.stubGlobal("getComputedStyle", (of: FakeCanvas) => ({
    getPropertyValue: (name: string) => (name === "--slide-wash" ? of.wash : " 0.3s"),
  }));
  vi.stubGlobal("requestAnimationFrame", (frame: (now: number) => void) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(heard: (entries: object[]) => void) {
        see = (target, isIntersecting) => {
          heard([{ target, isIntersecting }]);
        };
      }
      observe = vi.fn();
      unobserve = unwatched;
      disconnect = vi.fn();
    },
  );
  vi.stubGlobal(
    "MutationObserver",
    class {
      constructor(heard: () => void) {
        mutate = heard;
      }
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );
});

afterEach(() => {
  for (const slide of started) slide.stop();
  started = [];
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  takeCrashes();
});

describe("les bâtiments de la plaque bougent un peu (ADR 0292)", () => {
  it("la toile ne remplace l'image qu'une fois peinte, au repos, puis le mouvement monte", () => {
    start();
    expect(canvases.some(on)).toBe(false);
    run(20);
    expect(on(canvases[0])).toBe(true);
    expect(painted[0]).toMatchObject({ ids: ["mitochondrion"], forces: [0] });
    run(1000);
    expect(canvases.every(on)).toBe(true);
    const first = painted.find(({ ids }) => ids.length === 2);
    expect(first?.forces[1]).toBe(0);
    expect(painted.at(-1)?.forces).toEqual([1, 1]);
    expect(loaded).toEqual(["mitochondrion", "cilia"]);
  });

  it("sur un écran peu dense, la toile est deux fois plus petite, comme l'image réduite", () => {
    start();
    run(100);
    expect(canvases.map(({ width, height }) => [width, height])).toEqual([
      [204, 204],
      [204, 204],
    ]);
    vi.stubGlobal("devicePixelRatio", 1);
    started[0]?.set(true);
    run(100);
    expect(canvases[0]).toMatchObject({ width: 102, height: 102 });
  });

  it("quinze images par seconde, sur un écran de 60 comme de 120", () => {
    start();
    for (const hertz of [60, 120]) {
      const before = painted.length;
      run(4000, 1000 / hertz);
      expect(Math.abs(painted.length - before - 60)).toBeLessThan(3);
    }
  });

  it.each([
    ["l'onglet du navigateur caché", { hidden: true }],
    ["une fiche ou un coffre ouvert", { covered: true }],
  ])("%s : la boucle s'arrête, et reprend la pose où elle était", (_, hides) => {
    start();
    run(1000);
    const before = painted.at(-1)?.seconds ?? 0;
    Object.assign(page, hides);
    mutate();
    page.dispatchEvent(new Event("visibilitychange"));
    expect(frames).toHaveLength(0);
    const count = painted.length;
    run(5000);
    expect(painted).toHaveLength(count);
    Object.assign(page, { hidden: false, covered: false });
    mutate();
    page.dispatchEvent(new Event("visibilitychange"));
    run(90);
    expect(painted.length).toBeGreaterThan(count);
    expect((painted.at(-1)?.seconds ?? 9) - before).toBeLessThan(0.1);
  });

  it("l'écran Cellule quitté, ou un bâtiment glissé du doigt : la boucle s'arrête", () => {
    const slide = start();
    run(200);
    slide.set(false);
    expect(frames).toHaveLength(0);
    slide.set(true);
    expect(frames).toHaveLength(1);
  });

  it("un bâtiment hors de l'écran n'est pas dessiné ; aucun à l'écran, rien ne tourne", () => {
    start();
    run(200);
    const [mito, cilia] = canvases as [FakeCanvas, FakeCanvas];
    see(mito, false);
    run(90);
    expect(painted.at(-1)?.ids).toEqual(["cilia"]);
    see(cilia, false);
    expect(frames).toHaveLength(0);
  });

  it("une image pas encore arrivée attend, sans être redemandée", () => {
    const late = board("wall", false);
    canvases = [late];
    start();
    expect(frames).toHaveLength(0);
    Object.assign(late.image, { complete: true, naturalWidth: 192 });
    late.image.dispatchEvent(new Event("load"));
    run(90);
    expect(on(late)).toBe(true);
  });

  it("sans WebGL, l'image fixe reste, et on ne réessaie pas", () => {
    make.mockReturnValueOnce(null);
    const slide = start();
    run(500);
    expect(canvases.some(on)).toBe(false);
    expect(frames).toHaveLength(0);
    slide.set(false);
    slide.set(true);
    run(500);
    expect(make).toHaveBeenCalledOnce();
    expect(takeCrashes()).toEqual([]);
  });

  it("un dessin refusé : l'image fixe reste, et la panne est notée", () => {
    make.mockImplementationOnce(() => {
      throw new Error("dessin refusé");
    });
    start();
    run(500);
    expect(canvases.some(on)).toBe(false);
    expect(frames).toHaveLength(0);
    expect(takeCrashes()).toEqual(["dessin_casse"]);
  });

  it("le contexte perdu : l'image fixe revient, et le mouvement au retour sur l'écran", () => {
    const slide = start();
    run(500);
    lose();
    expect(canvases.some(on)).toBe(false);
    run(500);
    expect(frames).toHaveLength(0);
    expect(takeCrashes()).toEqual(["webgl_perdu"]);
    slide.set(false);
    slide.set(true);
    run(500);
    expect(make).toHaveBeenCalledTimes(2);
    expect(canvases.every(on)).toBe(true);
  });

  it("la couleur choisie se voit aussitôt, même sous la fiche des couleurs", () => {
    const slide = start();
    run(500);
    Object.assign(page, { covered: true });
    mutate();
    const [mito] = canvases as [FakeCanvas];
    mito.wash = "#804020";
    slide.set(true);
    expect(frames).toHaveLength(0);
    expect(painted.at(-1)?.tints).toEqual([WASH_STRENGTH, 0]);
  });

  it("un bâtiment entré en chantier n'est plus suivi ; un nouveau l'est", () => {
    const slide = start();
    run(500);
    const gone = canvases[0];
    const born = board("vacuole");
    canvases = [canvases[1] as FakeCanvas, born];
    slide.set(true);
    expect(unwatched).toHaveBeenCalledExactlyOnceWith(gone);
    see(born, true);
    run(500);
    expect(painted.at(-1)?.ids).toEqual(["cilia", "vacuole"]);
  });

  it("retiré : boucle arrêtée, contexte rendu, images fixes à l'écran", () => {
    const slide = start();
    run(500);
    slide.stop();
    expect(frames).toHaveLength(0);
    expect(stopped).toHaveBeenCalledOnce();
    expect(canvases.some(on)).toBe(false);
  });
});

describe("le dessin vivant tombe sur l'image fixe", () => {
  const css = readSheet("../ui/SlideLayer.css");

  it("la toile dépasse de la même marge que le dessin y est réduit", () => {
    const grown = LIVING_BOARD / 192;
    expect(ruleOf(css, ".slide-living")).toContain(`scale: ${String(grown)};`);
    expect(LIVING_VERTEX).toContain(`*${String(LIVING_BOARD)}./192.`);
  });

  it("le lavis a la même force sur la toile que sur l'image", () => {
    expect(ruleOf(css, ".slide-wash")).toContain(`opacity: ${String(WASH_STRENGTH)};`);
  });

  it("chaque bâtiment du tour a sa formule", () => {
    const ring = ORGANELLE_IDS.filter((id) => id !== "nucleus" && !RETIRED_ORGANELLES.includes(id));
    expect([...LIVING_IDS].sort()).toEqual([...ring].sort());
    LIVING_IDS.forEach((_, rank) => {
      expect(LIVING_FRAGMENT).toContain(`if(k==${String(rank)})`);
    });
  });
});
