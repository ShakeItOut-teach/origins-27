import { MICRO, closedRanks, createPlayer } from "@o27/core";
import type { ClosedRank, PlayerState } from "@o27/core";
import { createElement, isValidElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { ClosedLevel } from "./ClosedLevel";
import { HelpFoldButton } from "./HelpFold";
import { TroopSummary } from "./TroopSummary";

/**
 * Les touchers du Centrosome sans texte (ADR 0131, C-10, C-17) : le « ? » de la tête, et une
 * silhouette fermée. Les composants sont sans état : la page garde ce qui est ouvert ou marqué.
 */
const T0 = 1_800_000_000_000;
const nothing = (): void => undefined;

/** Un joueur du palier 8, le niveau 2 acquis : les niveaux 3 à 5 sont fermés. */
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

/** Le bouton de ce `data-testid` ; le « ? » est dessiné par `HelpFoldButton`, sans état. */
function button(node: ReactNode, testId: string): { onClick: () => void } | null {
  if (Array.isArray(node)) {
    for (const child of node as ReactNode[]) {
      const found = button(child, testId);
      if (found) return found;
    }
    return null;
  }
  if (!isValidElement<{ children?: ReactNode; onClick?: () => void; "data-testid"?: string }>(node))
    return null;
  if (node.type === HelpFoldButton) {
    return button(HelpFoldButton(node.props as Parameters<typeof HelpFoldButton>[0]), testId);
  }
  if (node.type === "button" && node.props["data-testid"] === testId && node.props.onClick) {
    return { onClick: node.props.onClick };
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
  const props = (helpOpen: boolean, onHelp: () => void = nothing) => ({
    ...{ state: player(), picked: null, hasOld: true, helpOpen, onHelp },
    lang: "fr" as const,
  });
  const summary = (open: boolean, onHelp?: () => void) => TroopSummary(props(open, onHelp));

  it("ouvre l'aide : le geste `foldHelpCentrosome` est compté, la page l'ouvre", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    let toggled = 0;
    button(
      summary(false, () => {
        toggled += 1;
      }),
      "help-fold",
    )?.onClick();
    expect(toggled).toBe(1);
    expect(pendingGestures(shelf)).toEqual({ foldHelpCentrosome: 1 });
  });

  it("ouverte, l'aide se lit ; la refermer ne compte rien", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const html = renderToStaticMarkup(createElement(TroopSummary, props(true)));
    expect(html).toMatch(/<dl[^>]*id="centro-help"/);
    expect(html).not.toMatch(/<dl[^>]*hidden/);
    expect(html).toContain('data-testid="centro-help-closed"');
    expect(html).toContain('data-testid="centro-help-old"');
    button(summary(true), "help-fold")?.onClick();
    expect(pendingGestures(shelf)).toEqual({});
  });
});

describe("une silhouette fermée, touchée", () => {
  const level = (): ClosedRank => {
    const first = closedRanks(player())[0];
    if (first === undefined) throw new Error("aucun niveau fermé");
    return first;
  };
  const props = (asked: boolean, onAsk: (rank: number) => void = nothing) => ({
    level: level(),
    now: T0,
    lang: "fr" as const,
    onResearch: nothing,
    asked,
    onAsk,
  });

  it("compte `lockedTroops` et dit à la page quel niveau marquer", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const asked: number[] = [];
    const troop = level().troops[0] ?? "rotifer";
    button(
      ClosedLevel(props(false, (rank) => asked.push(rank))),
      `troop-locked-${troop}`,
    )?.onClick();
    expect(asked).toEqual([level().rank]);
    expect(pendingGestures(shelf)).toEqual({ lockedTroops: 1 });
  });

  it("marqué, le niveau se distingue ; sinon, non", () => {
    const marked = renderToStaticMarkup(createElement(ClosedLevel, props(true)));
    const plain = renderToStaticMarkup(createElement(ClosedLevel, props(false)));
    expect(marked).toMatch(/<li[^>]*data-asked=""/);
    expect(plain).not.toContain("data-asked");
  });
});
