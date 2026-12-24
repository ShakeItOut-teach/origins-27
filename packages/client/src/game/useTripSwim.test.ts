import type * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useTripSwim } from "./useTripSwim";
import { forgetHooks, playEffects, renderHeld } from "../ui/heldHooks.fixture";
import { fakeBoards } from "./tripBoards.fixture";
import { dropLay, PHONE, swimTo, tripTo } from "./tripSwim.fixture";
import type { TripSwim } from "./useTripSwim";
import type { WorldCamera, WorldFrame } from "./worldView";

vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  ...(await import("../ui/heldHooks.fixture")).heldHooks,
}));

const LAY = dropLay(4, PHONE);
const SCENE = { room: null, trips: [swimTo(LAY, tripTo("h:-5:1"))] };
const START: WorldCamera = { x: 0, y: 0, span: 16 };

let asked = new Map<number, (at: number) => void>();
let boards = fakeBoards();
let page = { state: "visible", tell: (): void => undefined };
type Tell = (said: { readonly matches: boolean }) => void;
const still: { matches: boolean; tell: Tell } = { matches: false, tell: () => undefined };
let sea = { current: boards.board("sea").canvas };

beforeEach(() => {
  asked = new Map();
  boards = fakeBoards();
  sea = { current: boards.board("sea").canvas };
  page = { state: "visible", tell: () => undefined };
  still.matches = false;
  still.tell = () => undefined;
  let last = 0;
  for (const [name, stub] of Object.entries(boards.stubs)) vi.stubGlobal(name, stub);
  vi.stubGlobal("document", {
    ...boards.stubs.document,
    documentElement: {},
    get visibilityState() {
      return page.state;
    },
    addEventListener: (_: string, tell: () => void) => (page.tell = tell),
    removeEventListener: () => (page.tell = () => undefined),
  });
  vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => "1s" }));
  vi.stubGlobal("matchMedia", () => ({
    matches: still.matches,
    addEventListener: (_: string, tell: Tell) => (still.tell = tell),
    removeEventListener: () => (still.tell = () => undefined),
  }));
  vi.stubGlobal("requestAnimationFrame", (step: (at: number) => void) => {
    last += 1;
    asked.set(last, step);
    return last;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => asked.delete(id));
});

afterEach(() => {
  forgetHooks();
  vi.unstubAllGlobals();
});

function render(more: Partial<TripSwim> = {}): void {
  for (let turn = 0; turn < 2; turn += 1) {
    renderHeld(
      (props: TripSwim) => {
        useTripSwim(sea, props);
      },
      {
        scene: SCENE,
        now: 30_000,
        home: LAY.ground.home,
        frame: PHONE,
        view: null,
        wash: "--pigment-violet-wash",
        hidden: false,
        ...more,
      },
    );
    playEffects();
  }
}

function play(at: number): void {
  const steps = [...asked.values()];
  asked.clear();
  for (const step of steps) step(at);
}

const stamps = (): number =>
  boards.draws.filter(({ board, what }) => board === "sea" && what === "drawImage").length;

describe("la toile des troupes et sa boucle", () => {
  it("ouverte, elle dessine à chaque image ; cachée, elle rend sa demande", () => {
    render();
    play(16);
    play(32);
    expect(stamps()).toBe(10);
    expect(asked.size).toBe(1);
    render({ hidden: true });
    expect(asked.size).toBe(0);
    render();
    expect(asked.size).toBe(1);
  });

  it("démontée, elle ne laisse ni demande, ni écoute", () => {
    render();
    const removed = vi.spyOn(document, "removeEventListener");
    forgetHooks();
    expect(asked.size).toBe(0);
    expect(removed).toHaveBeenCalledOnce();
  });

  it("l'onglet du navigateur caché l'arrête, son retour la relance", () => {
    render();
    page.state = "hidden";
    page.tell();
    render();
    expect(asked.size).toBe(0);
    page.state = "visible";
    page.tell();
    render();
    expect(asked.size).toBe(1);
  });

  it("« réduire les animations », même réglé en route : un dessin, plus d'image demandée", () => {
    render();
    still.tell({ matches: true });
    render();
    expect(asked.size).toBe(0);
    expect(stamps()).toBe(5);
    render({ now: 30_250 });
    expect(stamps()).toBe(5);
  });

  it("dans l'océan, elle suit la caméra que la carte vient de montrer", () => {
    type Move = (camera: WorldCamera, frame: WorldFrame) => void;
    let move: Move = () => undefined;
    const view = {
      look: () => START,
      watch: (draw: Move) => {
        move = draw;
        return () => undefined;
      },
    };
    render({ home: { x: 0, y: 0 }, view });
    play(16);
    const shifts = (): unknown[] =>
      boards.draws
        .filter(({ board, what }) => board === "sea" && what === "translate")
        .map(({ args }) => args[0]);
    expect(shifts().at(-1)).toBeCloseTo(PHONE.width / 2);
    move({ ...START, x: 2 }, PHONE);
    expect(shifts().at(-1)).toBeCloseTo(PHONE.width / 2 - 2 * (PHONE.width / 16));
  });
});
