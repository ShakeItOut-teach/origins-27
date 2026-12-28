import { createPlayer } from "@o27/core";
import type * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { NucleusMenuContext } from "../game/nucleusMenu";
import type { OpenMenu } from "../game/nucleusMenu";
import { CellStage } from "./CellStage";
import { propsOf, renderHeld, walk } from "./heldHooks.fixture";
import { NucleusMenu } from "./SlideParts";

vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  ...(await import("./heldHooks.fixture")).heldHooks,
}));

const NOW = Date.UTC(2026, 11, 20, 9, 0);
const state = { ...createPlayer(3, NOW - 86_400_000, NOW), tier: 9 };
const noop = (): void => undefined;

const stage = (shown: boolean): unknown =>
  renderHeld(CellStage, {
    state,
    lang: "fr",
    shown,
    onPick: noop,
    onOpen: noop,
    onOrder: () => true,
    children: null,
  });

describe("le menu du noyau, quand la Cellule se cache (G-18)", () => {
  it("il se ferme pour de bon : il ne se rouvre pas seul au retour sur la Cellule", () => {
    const context = walk(stage(true)).find((node) => (node.type as unknown) === NucleusMenuContext)
      ?.props as { readonly value: OpenMenu } | undefined;
    context?.value({} as HTMLElement);
    expect(propsOf(stage(true), NucleusMenu)).not.toBeNull();
    expect(propsOf(stage(false), NucleusMenu)).toBeNull();
    expect(propsOf(stage(true), NucleusMenu)).toBeNull();
  });
});
