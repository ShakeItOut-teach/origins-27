import { afterEach, describe, expect, it, vi } from "vitest";
import { readyBoard } from "./readyBoard";

const PHONE = { width: 375, height: 667 };

function fakeBoard(hasContext = true) {
  const size = { width: 300, height: 150 };
  const writes: string[] = [];
  const setTransform = vi.fn();
  const canvas = {
    get width() {
      return size.width;
    },
    set width(to: number) {
      writes.push("width");
      size.width = to;
    },
    get height() {
      return size.height;
    },
    set height(to: number) {
      writes.push("height");
      size.height = to;
    },
    getContext: () => (hasContext ? ctx : null),
  };
  const ctx = { canvas, setTransform };
  return { board: canvas as unknown as HTMLCanvasElement, ctx, size, writes, setTransform };
}

describe("préparer une toile", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("ne rend rien tant que la toile manque", () => {
    vi.stubGlobal("devicePixelRatio", 1);
    expect(readyBoard(null, PHONE)).toBeNull();
  });

  it("ne rend rien et n'écrit rien quand la toile n'a pas de contexte 2D", () => {
    vi.stubGlobal("devicePixelRatio", 1);
    const { board, writes } = fakeBoard(false);
    expect(readyBoard(board, PHONE)).toBeNull();
    expect(writes).toEqual([]);
  });

  it("laisse la toile intacte tant que la largeur est nulle", () => {
    vi.stubGlobal("devicePixelRatio", 1);
    const { board, size, writes, setTransform } = fakeBoard();
    expect(readyBoard(board, { width: 0, height: 667 })).toBeNull();
    expect(size).toEqual({ width: 300, height: 150 });
    expect(writes).toEqual([]);
    expect(setTransform).not.toHaveBeenCalled();
  });

  it("à la netteté 1, prend la taille demandée et rend le contexte", () => {
    vi.stubGlobal("devicePixelRatio", 1);
    const { board, ctx, size, setTransform } = fakeBoard();
    expect(readyBoard(board, PHONE)).toBe(ctx);
    expect(size).toEqual({ width: 375, height: 667 });
    expect(setTransform.mock.calls).toEqual([[1, 0, 0, 1, 0, 0]]);
  });

  it("à la netteté 1,5, arrondit la taille au pixel entier", () => {
    vi.stubGlobal("devicePixelRatio", 1.5);
    const { board, size, setTransform } = fakeBoard();
    readyBoard(board, PHONE);
    expect(size).toEqual({ width: 563, height: 1001 });
    expect(setTransform.mock.calls).toEqual([[1.5, 0, 0, 1.5, 0, 0]]);
  });

  it("ramène la netteté 3 à 2", () => {
    vi.stubGlobal("devicePixelRatio", 3);
    const { board, size, setTransform } = fakeBoard();
    readyBoard(board, PHONE);
    expect(size).toEqual({ width: 750, height: 1334 });
    expect(setTransform.mock.calls).toEqual([[2, 0, 0, 2, 0, 0]]);
  });

  it("à taille égale, ne réécrit pas la taille et repose la transformation", () => {
    vi.stubGlobal("devicePixelRatio", 2);
    const { board, writes, setTransform } = fakeBoard();
    readyBoard(board, PHONE);
    expect(writes).toEqual(["width", "height"]);
    readyBoard(board, PHONE);
    expect(writes).toEqual(["width", "height"]);
    expect(setTransform).toHaveBeenCalledTimes(2);
  });
});
