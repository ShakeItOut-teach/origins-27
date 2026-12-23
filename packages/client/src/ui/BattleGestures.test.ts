import type * as React from "react";
import type { ReactElement } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { battleFacing } from "../game/battleReport";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { mountLive } from "../game/liveHooks.fixture";
import { hasBattle } from "../game/reportText";
import { BattleSheet } from "./BattleSheet";
import { BattleWhy } from "./BattleWhy";
import { player, report } from "./battleSheet.fixture";
import { walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

interface Fold {
  readonly onToggle: (event: { readonly currentTarget: { readonly open: boolean } }) => void;
}

function shelf(): Pick<Storage, "getItem" | "setItem"> {
  const kept = new Map<string, string>();
  return {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => {
      kept.set(key, value);
    },
  };
}

afterEach(() => {
  countGesturesOn(null);
});

it("un rapport ouvert compte `storyRead` une fois, même après plusieurs tics", () => {
  const storage = shelf();
  countGesturesOn(storage);
  const state = player();
  const props = {
    state,
    lang: "fr" as const,
    report: report(),
    known: true,
    onClose: () => undefined,
  };
  const view = mountLive(BattleSheet, props);
  for (const later of [250, 500, 750])
    view.set({ ...props, state: { ...state, now: state.now + later } });
  expect(pendingGestures(storage)).toEqual({ storyRead: 1 });
  view.unmount();
});

it("déplier l'explication compte `storyDetail` et la calcule, la replier non", () => {
  const storage = shelf();
  countGesturesOn(storage);
  const state = player();
  const shown = report();
  if (!hasBattle(shown)) throw new Error("combat attendu");
  const view = mountLive(BattleWhy, {
    lang: "fr" as const,
    state,
    report: shown,
    camps: battleFacing("fr", state, shown).camps,
  });
  const fold = (): ReactElement<Fold> => walk(view.tree())[0] as unknown as ReactElement<Fold>;
  const closed = walk(view.tree()).length;
  fold().props.onToggle({ currentTarget: { open: true } });
  expect(walk(view.tree()).length).toBe(closed + 1);
  expect(pendingGestures(storage)).toEqual({ storyDetail: 1 });
  fold().props.onToggle({ currentTarget: { open: false } });
  expect(walk(view.tree()).length).toBe(closed);
  expect(pendingGestures(storage)).toEqual({ storyDetail: 1 });
  view.unmount();
});
