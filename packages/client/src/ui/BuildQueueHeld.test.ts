import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type * as React from "react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { BuildQueue } from "./BuildQueue";
import { forgetHooks, propsOf, renderHeld, walk } from "./heldHooks.fixture";
import { QueueSheet } from "./QueueSheet";

vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  ...(await import("./heldHooks.fixture")).heldHooks,
}));

const empty = { ...createPlayer(7, 0, 1000), tier: 4 };
const queued: PlayerState = {
  ...empty,
  buildQueue: [{ organelle: "vacuole", toLevel: 7, paid: { sugar: 0, bricks: 0 } }],
};
const rendered = (state: PlayerState): unknown =>
  renderHeld(BuildQueue, { state, lang: "fr", onOrder: () => true });
const sheetOf = (state: PlayerState) => propsOf(rendered(state), QueueSheet);
const triggerOf = (state: PlayerState) =>
  walk(rendered(state)).find(({ type }) => type === "button");
const touch = (state: PlayerState): void => {
  (triggerOf(state)?.props as { readonly onClick?: () => void } | undefined)?.onClick?.();
};
const linesOf = (sheet: Parameters<typeof QueueSheet>[0]): (string | undefined)[] => {
  const dialog = renderHeld(QueueSheet, sheet) as ReactElement<{
    readonly children: (id: string) => unknown;
  }>;
  return walk(dialog.props.children("t"))
    .filter(({ type }) => type === "li")
    .map(({ props }) => (props as { readonly "data-testid"?: string })["data-testid"]);
};
const running: PlayerState = {
  ...empty,
  construction: { organelle: "vacuole", toLevel: 7, endsAt: 5000, durationMs: 5000, helped: false },
};

const items = new Map<string, string>();
const shelf = {
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => {
    items.set(key, value);
  },
};

beforeEach(() => {
  countGesturesOn(shelf);
});

afterEach(() => {
  countGesturesOn(null);
  items.clear();
  forgetHooks();
});

describe("la fiche de la file, ouverte depuis la rangée (ADR 0179)", () => {
  it("s'ouvre au toucher de la rangée, et se ferme par sa croix", () => {
    expect(sheetOf(queued)).toBeNull();
    touch(queued);
    const sheet = sheetOf(queued);
    expect(sheet).not.toBeNull();
    sheet?.onClose();
    expect(sheetOf(queued)).toBeNull();
  });

  it("compte le geste « file ouverte » (C-17)", () => {
    touch(queued);
    expect(pendingGestures(shelf)).toEqual({ queueSheet: 1 });
  });

  it("se ferme pour de bon quand la file se vide : elle ne revient pas seule", () => {
    touch(queued);
    expect(sheetOf(queued)).not.toBeNull();
    expect(sheetOf(empty)).toBeNull();
    expect(sheetOf(queued)).toBeNull();
  });

  it("reste ouverte tant qu'un chantier avance : celui monté en tête se finit aussi", () => {
    touch({ ...running, buildQueue: queued.buildQueue });
    expect(sheetOf(running)).not.toBeNull();
    expect(sheetOf(empty)).toBeNull();
    expect(sheetOf(running)).toBeNull();
  });

  it("paraît dès qu'un chantier avance, rien n'attendant, et ouvre la fiche avec la seule ligne en tête", () => {
    expect(triggerOf(running)).toBeDefined();
    expect(sheetOf(running)).toBeNull();
    touch(running);
    const sheet = sheetOf(running);
    expect(sheet).not.toBeNull();
    if (sheet !== null) expect(linesOf(sheet)).toEqual(["build-queue-running"]);
  });

  it("sans chantier ni file, pas de déclencheur ; avant le palier de la file non plus (F-03)", () => {
    expect(triggerOf(empty)).toBeUndefined();
    expect(triggerOf({ ...running, tier: 0 })).toBeUndefined();
  });
});
