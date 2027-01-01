import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { faceFrame, faceScene, paintFace } from "./stillFace";

const BORN = createPlayer(1, 0, 4);
const GROWN: PlayerState = {
  ...BORN,
  organelles: { ...BORN.organelles, cilia: 7, wall: 7, golgi: 3 },
  mutations: ["swiftCilia", "thrift", "flagellum"],
};

function inksOf(state: PlayerState, size: "icon" | "big") {
  const inks = new Set<unknown>();
  const alphas: unknown[] = [];
  const ctx = new Proxy<Record<string, unknown>>(
    {},
    {
      get: () => () => undefined,
      set: (_, name, value) => {
        if (name === "fillStyle" || name === "strokeStyle") inks.add(value);
        if (name === "globalAlpha") alphas.push(value);
        return true;
      },
    },
  );
  const board = { width: 0, height: 0, getContext: () => ctx };
  paintFace(board as unknown as HTMLCanvasElement, faceScene(state, size), size);
  return {
    inks: [...inks].sort().join(),
    wide: board.width,
    faintest: Math.min(...alphas.map(Number)),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("la vraie cellule du joueur sur son bouton et son profil (ADR 0281)", () => {
  it("en petit, garde ses organites et sa teinte, sans les traits trop fins", () => {
    const small = faceScene(GROWN, "icon");
    expect(small.creature.traits).toEqual(["spots"]);
    expect(small.organelles).toEqual({ ...GROWN.organelles, cilia: 0, wall: 0 });
    expect(small.creature.hue).toBe(faceScene(GROWN, "big").creature.hue);
  });

  it("en grand, montre toutes ses évolutions, et leur laisse la place", () => {
    const big = faceScene(GROWN, "big");
    expect(big.creature.traits).toEqual(["longCilia", "spots", "whip"]);
    expect(faceFrame(big).side).toBeGreaterThan(faceFrame(faceScene(BORN, "big")).side);
    expect(faceFrame(faceScene({ ...BORN, mutations: ["flagellum"] }, "big")).x).toBeLessThan(0);
  });

  it("sa teinte et un organite de plus changent le dessin", () => {
    vi.stubGlobal("devicePixelRatio", 2);
    const blue = inksOf({ ...BORN, pigment: "cobalt" }, "icon");
    expect(blue.wide).toBe(80);
    expect(inksOf({ ...BORN, pigment: "verdigris" }, "icon").inks).not.toBe(blue.inks);
    const organelles = { ...BORN.organelles, lysosome: 1 };
    expect(inksOf({ ...BORN, pigment: "cobalt", organelles }, "icon").inks).not.toBe(blue.inks);
  });

  it("ne pose aucun halo : le fond reste transparent", () => {
    vi.stubGlobal("devicePixelRatio", 2);
    expect(inksOf(GROWN, "icon").faintest).toBeGreaterThan(0.01);
    expect(inksOf(GROWN, "big").faintest).toBeGreaterThan(0.01);
  });

  it("sans toile, le dit : l'ancien dessin garde alors la place", () => {
    const board = { getContext: () => null } as unknown as HTMLCanvasElement;
    expect(() => {
      paintFace(board, faceScene(BORN, "icon"), "icon");
    }).toThrow();
  });
});
