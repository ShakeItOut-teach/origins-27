import type * as React from "react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as focus from "../game/dialogFocus";
import { mountLive } from "../game/liveHooks.fixture";
import { Dialog } from "./Dialog";
import { walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("le dialogue du jeu et son contenu qui change seul (F-12)", () => {
  it("il surveille son contenu tant qu'il est ouvert, une seule fois, puis s'arrête", () => {
    vi.stubGlobal("document", {});
    const panel = { nom: "la fiche" };
    const stop = vi.fn();
    vi.spyOn(focus, "holdDialog").mockReturnValue(() => undefined);
    vi.spyOn(focus, "keepFocus").mockReturnValue(undefined);
    const watch = vi.spyOn(focus, "watchFocus").mockReturnValue(stop);
    const props = { veilClassName: "veil", className: "sheet", children: "texte" };
    const dialog = mountLive(Dialog, props, (tree) => {
      for (const { props: held } of walk(tree) as ReactElement<{ ref?: { current: unknown } }>[])
        if (held.ref !== undefined) held.ref.current = panel;
    });
    dialog.set({ ...props, children: "autre texte" });
    expect(watch.mock.calls).toEqual([[panel, document]]);
    expect(stop).not.toHaveBeenCalled();
    dialog.unmount();
    expect(stop).toHaveBeenCalledTimes(1);
  });
});
