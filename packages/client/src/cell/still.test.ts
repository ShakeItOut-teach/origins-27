import { createPlayer, describeCreature } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cellScene } from "./scene";
import { paintStill, stillZoom } from "./still";

const BORN = createPlayer(1, 0, 4);
const look = (change: Partial<PlayerState> = {}) => {
  const state = { ...BORN, ...change };
  return cellScene(state, describeCreature(state));
};

function painted(change?: Partial<PlayerState>): { inks: string; moves: number; width: number } {
  const inks = new Set<unknown>();
  let moves = 0;
  const ctx = new Proxy<Record<string, unknown>>(
    {},
    {
      get: () => () => {
        moves += 1;
      },
      set: (_, name, value) => {
        if (name === "fillStyle" || name === "strokeStyle") inks.add(value);
        return true;
      },
    },
  );
  const board = { width: 0, height: 0, getContext: () => ctx };
  paintStill(board as unknown as HTMLCanvasElement, look(change), "case");
  return { inks: [...inks].sort().join(), moves, width: board.width };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("la cellule du joueur, peinte une fois pour la carte", () => {
  it("prend sa teinte et ses évolutions, comme dans l'onglet Cellule", () => {
    vi.stubGlobal("devicePixelRatio", 2);
    const plain = painted({ pigment: "cobalt" });
    expect(painted({ pigment: "verdigris" }).inks).not.toBe(plain.inks);
    expect(painted({ pigment: "cobalt", mutations: ["swiftCilia"] }).moves).toBeGreaterThan(
      plain.moves,
    );
    expect(painted({ pigment: "cobalt" })).toEqual(plain);
  });

  it("reste nette sur un écran fin, sans toile démesurée", () => {
    vi.stubGlobal("devicePixelRatio", 2);
    expect(painted().width).toBe(174);
    vi.stubGlobal("devicePixelRatio", 5);
    expect(painted().width).toBe(261);
  });

  it("sans toile, le dit : l'ancien dessin garde alors la place", () => {
    const board = { width: 0, height: 0, getContext: () => null } as unknown as HTMLCanvasElement;
    expect(() => {
      paintStill(board, look(), "case");
    }).toThrow();
  });

  it("de longs cils ne rapetissent pas son corps de plus d'un cinquième", () => {
    const born = stillZoom(look());
    expect(stillZoom(look({ mutations: ["swiftCilia"] })) / born).toBeGreaterThan(0.8);
  });
});
