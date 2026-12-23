import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PARTIES } from "../game/hatchParty";
import { BOX, figureCount } from "../game/hatchParty.fixture";
import type { PartyLevel } from "../game/hatchParty";
import { openPartyStage } from "./partyStage";

const INKS = { bone: "bone", ink: "ink", tones: ["tone"] };

let asked: ((now: number) => void)[] = [];
let drawn: string[] = [];

function pen(name: string, args: readonly unknown[]): void {
  if (name === "clearRect") drawn = [];
  if (name === "drawImage" || name === "setTransform")
    drawn.push(`${name} ${args.filter((one) => typeof one === "number").join(" ")}`);
}

function board(): HTMLCanvasElement {
  const held: Record<string, unknown> = {};
  const ctx = new Proxy(held, {
    get: (known, name: string) =>
      name in known
        ? known[name]
        : (...args: unknown[]) => {
            pen(name, args);
          },
  });
  return { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
}

function stage(level: PartyLevel, durationMs: number, density = 1) {
  const canvas = board();
  const party = PARTIES[level];
  const opened = openPartyStage({ canvas, party, inks: INKS, durationMs, density, giant: null });
  return { ...opened, canvas };
}

function play(now: number): void {
  const [next] = asked;
  asked = [];
  next?.(now);
}

beforeEach(() => {
  asked = [];
  drawn = [];
  vi.stubGlobal("document", { createElement: board });
  vi.stubGlobal("requestAnimationFrame", (run: (now: number) => void) => asked.push(run));
  vi.stubGlobal("cancelAnimationFrame", () => {
    asked = [];
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("la planche de la fête s'arrête toujours (F-16)", () => {
  it("elle demande une image à la fois, et plus aucune une fois finie", () => {
    const { resize } = stage("rare", 1000);
    resize(BOX);
    for (const now of [100, 600]) {
      expect(asked).toHaveLength(1);
      play(now);
    }
    expect(asked).toHaveLength(1);
    play(1100);
    expect(asked).toHaveLength(0);
  });

  it("fermée en pleine fête, elle ne demande plus rien", () => {
    const { resize, stop } = stage("mythic", 6000);
    resize(BOX);
    play(0);
    stop();
    expect(asked).toHaveLength(0);
  });

  it("passée d'un toucher, elle montre aussitôt la même image que sans animation", () => {
    const skipped = stage("legendary", 4000);
    skipped.resize(BOX);
    play(0);
    play(500);
    skipped.settle();
    const after = [...drawn];
    expect(asked).toHaveLength(0);
    stage("legendary", 0).resize(BOX);
    expect(drawn).toEqual(after);
    expect(drawn.length).toBeGreaterThan(40);
    expect(asked).toHaveLength(0);
  });

  it("redimensionnée une fois calme, elle se redessine sans se rejouer", () => {
    const { resize, canvas } = stage("epic", 0);
    resize(BOX);
    resize({ ...BOX, width: 800 });
    expect(canvas.width).toBe(800);
    expect(drawn.length).toBeGreaterThan(0);
    expect(asked).toHaveLength(0);
  });

  it("redimensionnée en pleine fête, elle se redessine aussitôt", () => {
    const { resize } = stage("rare", 1000);
    resize(BOX);
    play(0);
    play(500);
    drawn = [];
    resize({ ...BOX, width: 800 });
    expect(drawn.filter((one) => one.startsWith("drawImage")).length).toBeGreaterThan(0);
    expect(asked).toHaveLength(1);
  });

  it("ses figures ne sont gravées qu'une fois", () => {
    const createElement = vi.fn(board);
    vi.stubGlobal("document", { createElement });
    const { resize } = stage("mythic", 6000);
    resize(BOX);
    const engraved = createElement.mock.calls.length;
    expect(engraved).toBeGreaterThan(0);
    resize({ ...BOX, width: 800 });
    expect(createElement).toHaveBeenCalledTimes(engraved);
  });

  it("elle ne pose aucune figure hors de l'écran", () => {
    stage("mythic", 0).resize(BOX);
    let place: number[] = [];
    let seen = 0;
    for (const one of drawn) {
      const [name, ...rest] = one.split(" ");
      const numbers = rest.map(Number);
      if (name === "setTransform") place = numbers;
      else {
        const [x = NaN, y = NaN] = place.slice(4);
        const reach = (numbers[2] ?? NaN) * Math.SQRT1_2;
        expect(x + reach > 0 && x - reach < BOX.width, one).toBe(true);
        expect(y + reach > 0 && y - reach < BOX.height, one).toBe(true);
        seen += 1;
      }
    }
    expect(seen).toBeGreaterThan(40);
  });

  it("jamais plus de deux points par pixel, quel que soit l'écran", () => {
    const { resize, canvas } = stage("common", 0, 4);
    resize(BOX);
    expect(canvas.width).toBe(BOX.width * 2);
  });

  it("elle ne pose jamais plus d'images que la fête n'a de figures", () => {
    const { resize } = stage("mythic", 6000);
    resize(BOX);
    play(0);
    play(3000);
    const images = drawn.filter((one) => one.startsWith("drawImage"));
    expect(images.length).toBeGreaterThan(0);
    expect(images.length).toBeLessThanOrEqual(figureCount(PARTIES.mythic));
  });
});
