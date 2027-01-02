import { createPlayer, deserializeState, serializeState } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { PLAIN_PORTRAIT } from "@o27/data";
import type * as React from "react";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { paintStill } from "../cell/still";
import type * as still from "../cell/still";
import { mountLive } from "../game/liveHooks.fixture";
import { ownCell } from "../game/ownCell";
import { propsOf, walk } from "./heldHooks.fixture";
import { MapCell } from "./MapCell";
import { Portrait } from "./Portrait";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

vi.mock("../cell/still", async (original) => ({
  ...(await original<typeof still>()),
  paintStill: vi.fn(),
}));

const born = createPlayer(1, 0, 0);

function attach(tree: unknown): void {
  const canvas = walk(tree).find((node) => node.type === "canvas") as
    ReactElement<{ ref: { current: unknown } }> | undefined;
  if (canvas !== undefined) canvas.props.ref.current = {};
}

const mounted = (state: PlayerState) => mountLive(MapCell, { state, size: "case" }, attach);

beforeEach(() => {
  vi.mocked(paintStill).mockReset();
});

describe("sa cellule sur la carte et dans la fenêtre d'une remontée (ADR 0281)", () => {
  it("sans toile, l'ancien dessin de sa cellule prend la place", () => {
    expect(propsOf(mounted(born).tree(), Portrait)).toBeNull();
    vi.mocked(paintStill).mockImplementation(() => {
      throw new Error("pas de toile");
    });
    const tree = mounted(born).tree();
    expect(propsOf(tree, Portrait)).toMatchObject({
      ...ownCell(born),
      ...PLAIN_PORTRAIT,
      size: "case",
    });
    expect((walk(tree) as ReactElement[]).some(({ type }) => type === "canvas")).toBe(false);
  });

  it("une réponse du serveur identique ne redessine pas la cellule", () => {
    const mine: PlayerState = { ...born, pigment: "cobalt", mutations: ["thickWall"] };
    const board = mounted(mine);
    expect(paintStill).toHaveBeenCalledTimes(1);
    const again = deserializeState(serializeState(mine));
    board.set({ state: again, size: "case" });
    expect(paintStill).toHaveBeenCalledTimes(1);
    const changes: readonly Partial<PlayerState>[] = [
      { pigment: "ochre" },
      { organelles: { ...again.organelles, golgi: 1 } },
      { mutations: ["thickWall", "swiftCilia"] },
    ];
    for (const [index, change] of changes.entries()) {
      board.set({ state: { ...again, ...change }, size: "case" });
      expect(paintStill).toHaveBeenCalledTimes(index + 2);
    }
  });
});
