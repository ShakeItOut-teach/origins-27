import type * as React from "react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { EdgeTabs } from "./EdgeTabs";
import { walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

afterEach(() => {
  vi.unstubAllGlobals();
});

interface Marked {
  readonly "data-testid"?: string;
  readonly onClick?: () => void;
}

function touched(pages: boolean): { readonly picked: string[]; readonly tops: number[][] } {
  const picked: string[] = [];
  const tops: number[][] = [];
  vi.stubGlobal("window", {
    scrollTo: (x: number, y: number) => {
      tops.push([x, y]);
    },
  });
  const view = mountLive(EdgeTabs<"power" | "duel">, {
    lang: "fr",
    label: "Classement",
    tabs: [
      { id: "power", icon: "power", name: "Puissance", testId: "ranking-power" },
      { id: "duel", icon: "clash", name: "Duels", testId: "ranking-duel" },
    ],
    current: "power",
    onPick: (id) => picked.push(id),
    pages,
    children: null,
  });
  (walk(view.tree()) as ReactElement<Marked>[])
    .find((one) => one.props["data-testid"] === "ranking-duel")
    ?.props.onClick?.();
  return { picked, tops };
}

describe("les icônes du bord droit", () => {
  it("changer de tri remonte en haut, changer de page laisse faire la mémoire", () => {
    expect(touched(false)).toEqual({ picked: ["duel"], tops: [[0, 0]] });
    expect(touched(true)).toEqual({ picked: ["duel"], tops: [] });
  });
});
