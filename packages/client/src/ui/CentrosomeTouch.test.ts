import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { countGesturesOn, noteGesture, pendingGestures } from "../game/gestures";
import { legendHandlers } from "../game/useLegend";
import { CentrosomeHelp } from "./CentrosomeHelp";
import { LegendButton } from "./IconLegend";
import { heldLegend } from "./legend.fixture";
import { SheetHelp } from "./SheetLegend";

const T0 = 1_800_000_000_000;
const nothing = (): void => undefined;

function player(): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  const amount = 100_000 * MICRO;
  return {
    ...base,
    tier: 8,
    organelles: { ...base.organelles, nursery: 3 },
    resources: { sugar: amount, bricks: amount, proteins: amount },
    troopRank: 2,
  };
}

interface Touched {
  readonly onClick: () => void;
  readonly ref?: unknown;
}

function button(node: ReactNode, testId: string): Touched | null {
  if (Array.isArray(node)) {
    for (const child of node as ReactNode[]) {
      const found = button(child, testId);
      if (found) return found;
    }
    return null;
  }
  if (
    !isValidElement<{
      children?: ReactNode;
      onClick?: () => void;
      ref?: unknown;
      "data-testid"?: string;
    }>(node)
  )
    return null;
  if (node.type === LegendButton) {
    return button(LegendButton(node.props as Parameters<typeof LegendButton>[0]), testId);
  }
  if (node.type === "button" && node.props["data-testid"] === testId && node.props.onClick) {
    return { onClick: node.props.onClick, ref: node.props.ref };
  }
  return button(node.props.children, testId);
}

function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

afterEach(() => {
  countGesturesOn(null);
});

describe("le « ? » du Centrosome, touché", () => {
  const legendOf = (open: boolean, setOpen: (open: boolean) => void = nothing) =>
    heldLegend(
      open,
      legendHandlers({
        ...{ open, setOpen, focusButton: nothing, note: noteGesture },
        gesture: "foldHelpCentrosome",
      }).toggle,
    );
  type Legend = ReturnType<typeof legendOf>;
  const props = (legend: Legend) => ({
    ...{
      state: player(),
      picked: null,
      drawn: "hunter" as const,
      levels: true,
      short: false,
      legend,
    },
    lang: "fr" as const,
  });

  it("ouvre l'aide : le geste `foldHelpCentrosome` est compté", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const said: boolean[] = [];
    const closed = legendOf(false, (open) => said.push(open));
    button(SheetHelp(props(closed)), "legend-open")?.onClick();
    expect(said).toEqual([true]);
    expect(pendingGestures(shelf)).toEqual({ foldHelpCentrosome: 1 });
  });

  it("ouverte, l'aide se lit ; la refermer ne compte rien", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const said: boolean[] = [];
    const opened = legendOf(true, (open) => said.push(open));
    const html = renderToStaticMarkup(createElement(CentrosomeHelp, props(opened)));
    expect(html).toContain('data-testid="centro-help"');
    expect(html).toContain('data-testid="centro-help-closed"');
    expect(html).toContain('data-testid="centro-help-levels"');
    button(SheetHelp(props(opened)), "legend-open")?.onClick();
    expect(said).toEqual([false]);
    expect(pendingGestures(shelf)).toEqual({});
  });

  it("le « ? » et son aide sont tenus par useLegend : Échap referme l'aide seule", () => {
    const legend = legendOf(true);
    expect(button(SheetHelp(props(legend)), "legend-open")?.ref).toBe(legend.button);
    const region = renderToStaticMarkup(createElement(CentrosomeHelp, props(legend)));
    expect(region).toMatch(/^<div id="aide" role="region"/);
  });
});
