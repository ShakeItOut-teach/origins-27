import { createPlayer, deserializeState, serializeState } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type * as React from "react";
import type { ComponentProps, ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { paintFace } from "../cell/stillFace";
import type * as still from "../cell/stillFace";
import { mountLive } from "../game/liveHooks.fixture";
import { readSheet } from "../game/tokenSheet.fixture";
import { AccountFace } from "./AccountFace";
import { propsOf, walk } from "./heldHooks.fixture";
import { OnDemand } from "./OnDemand";
import { Portrait } from "./Portrait";
import { TrueCell } from "./TrueCell";
import { TrueCellBoard } from "./TrueCellBoard";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

vi.mock("../cell/stillFace", async (original) => ({
  ...(await original<typeof still>()),
  paintFace: vi.fn(),
}));

const state = createPlayer(1, 0, 0);
const attach = (tree: unknown): void => {
  const canvas = walk(tree).find((node) => node.type === "canvas") as
    ReactElement<{ ref: { current: unknown } }> | undefined;
  if (canvas !== undefined) canvas.props.ref.current = {};
};

beforeEach(() => {
  vi.mocked(paintFace).mockClear();
});

describe("la vraie cellule en haut à droite (ADR 0281)", () => {
  const face = (worn: PlayerState) =>
    mountLive(AccountFace, {
      store: { getState: () => worn, subscribe: () => () => undefined },
      lang: "fr",
    }).tree();

  it("se montre à qui n'a rien choisi", () => {
    expect(propsOf(face(state), TrueCell)).toMatchObject({ state, size: "icon" });
    expect(propsOf(face(state), Portrait)).toBeNull();
  });

  it("laisse la place au héros, au contour ou à l'eau que le joueur a choisis", () => {
    const plain = { figure: "cell", water: "night", outline: "membrane" } as const;
    for (const chosen of [
      { figure: "heros-ammonite" },
      { outline: "ferns" },
      { water: "cobalt" },
    ] as const) {
      const portrait = { ...plain, ...chosen };
      const tree = face({ ...state, portrait, apexTitle: "tyrannosaur" });
      expect(propsOf(tree, TrueCell)).toBeNull();
      expect(propsOf(tree, Portrait)).not.toBeNull();
    }
  });

  it("garde l'ancien dessin pendant le chargement, et si elle ne vient pas", () => {
    const own = mountLive(TrueCell, { state, lang: "fr", size: "icon" });
    const part = walk(own.tree()).find((node) => node.type === OnDemand) as
      ReactElement<ComponentProps<typeof OnDemand>> | undefined;
    for (const gap of [
      { kind: "waiting" },
      { kind: "missing", tries: 1, retry: () => undefined },
      { kind: "crashed" },
    ] as const)
      expect(propsOf(part?.props.still?.(gap), Portrait)).toMatchObject({ size: "icon" });
  });

  it("sans animation, l'ancien dessin ne reste pas posé sur la vraie cellule", () => {
    const styles = readSheet("../ui/TrueCell.css");
    expect(styles).toMatch(/\.true-cell-before \{[^}]*opacity: 0;/);
  });

  it("une réponse du serveur identique ne redessine pas la cellule", () => {
    const given = { size: "icon", before: null } as const;
    const mine: PlayerState = { ...state, pigment: "cobalt", mutations: ["thickWall"] };
    const board = mountLive(TrueCellBoard, { ...given, state: mine }, attach);
    expect(paintFace).toHaveBeenCalledTimes(1);
    const again = deserializeState(serializeState(mine));
    board.set({ ...given, state: again });
    expect(paintFace).toHaveBeenCalledTimes(1);
    board.set({ ...given, state: { ...again, mutations: ["thickWall", "swiftCilia"] } });
    expect(paintFace).toHaveBeenCalledTimes(2);
  });

  it("ne se redessine que si la cellule change, pas quand une réserve bouge", () => {
    const given = { size: "icon", before: null } as const;
    const board = mountLive(TrueCellBoard, { ...given, state });
    const canvas = walk(board.tree()).find((node) => node.type === "canvas") as
      ReactElement<{ ref: { current: unknown } }> | undefined;
    if (canvas !== undefined) canvas.props.ref.current = {};
    const show = (next: PlayerState): number => {
      board.set({ ...given, state: next });
      board.tree();
      return vi.mocked(paintFace).mock.calls.length;
    };
    const first = show({ ...state, pigment: "cobalt" });
    expect(first).toBeGreaterThan(0);
    const richer = { ...state, pigment: "cobalt", energy: state.energy + 1, now: 9 } as const;
    expect(show(richer)).toBe(first);
    expect(show({ ...richer, organelles: { ...state.organelles, golgi: 1 } })).toBe(first + 1);
    expect(show({ ...richer, pigment: "ochre" })).toBe(first + 2);
  });
});
