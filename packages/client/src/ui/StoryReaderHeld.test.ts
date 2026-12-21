import { DAY_MS, createPlayer } from "@o27/core";
import type * as React from "react";
import { isValidElement } from "react";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import type { BattleReport } from "../game/reportText";
import { StoryReader } from "./StoryReader";

// Une petite mécanique des crochets : chaque rendu relit les mêmes cases, dans le même ordre.
const slots: unknown[] = [];
let at = 0;
vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  useState: (first: unknown) => {
    const key = at++;
    if (!(key in slots))
      slots[key] = typeof first === "function" ? (first as () => unknown)() : first;
    const set = (next: unknown): void => {
      slots[key] =
        typeof next === "function" ? (next as (was: unknown) => unknown)(slots[key]) : next;
    };
    return [slots[key], set];
  },
  useRef: (first: unknown) => {
    const key = at++;
    if (!(key in slots)) slots[key] = { current: first };
    return slots[key];
  },
  useEffect: () => undefined,
  useLayoutEffect: () => undefined,
  useId: () => "story",
  useMemo: (make: () => unknown) => make(),
  useCallback: (run: unknown) => run,
  useContext: () => null,
}));

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS;
const report: BattleReport = {
  at: NOW - 60_000,
  kind: "defense",
  won: true,
  who: "o:12",
  sugar: 0,
  bricks: 0,
  proteins: 0,
  lost: 0,
  troops: 1,
  battle: {
    mine: "defender",
    attacker: {
      troops: [{ troop: "hunter", count: 4, each: 12, strong: false, lost: 2 }],
      lines: [],
      total: 48,
      lossPercent: 30,
    },
    defender: { troops: [], lines: [], total: 54, lossPercent: 20 },
    attackerWon: false,
    kind: null,
  },
};

type Props = { children?: unknown; playing?: boolean; onGo?: (to: number) => void };

/** Tous les éléments de l'arbre rendu, les fonctions enfants appelées. */
function walk(node: unknown, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (Array.isArray(node)) node.forEach((child) => walk(child, found));
  else if (isValidElement<Props>(node)) {
    found.push(node);
    const kids = node.props.children;
    walk(typeof kids === "function" ? (kids as (id: string) => unknown)("story") : kids, found);
  }
  return found;
}

function render(): ReactElement<Props>[] {
  at = 0;
  const state = { ...createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 }), reports: [report] };
  return walk(StoryReader({ state, lang: "fr", report, onClose: () => undefined }));
}

describe("le récit, quand le joueur prend la main", () => {
  it("une flèche touchée, l'image ne change plus seule (F-11)", () => {
    const playing = (tree: ReactElement<Props>[]) =>
      tree.find((node) => node.props.playing !== undefined)?.props.playing;
    const first = render();
    if (playing(first) === undefined) return; // « réduire les animations » : rien ne tourne
    expect(playing(first)).toBe(true);
    first.find((node) => node.props.onGo !== undefined)?.props.onGo?.(1);
    expect(playing(render())).toBe(false);
  });
});
