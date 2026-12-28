import { createPlayer, DAY_MS } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { vi } from "vitest";
import { MAP_MEMORY_KEY } from "../game/mapMemory";
import { MapView } from "./MapView";

const SEASON = 1_800_000_000_000;
const noop = (): void => undefined;

export const FRAME = { width: 375, height: 509 };

export const state: PlayerState = {
  ...createPlayer(7, SEASON, SEASON + 5 * DAY_MS, { worldSeed: 27, slot: 4 }),
  tier: 9,
};

export const mapProps = (world: boolean, hidden = false): ComponentProps<typeof MapView> => ({
  hidden,
  isSettled: true,
  state,
  lang: "fr",
  showPrey: true,
  showWorld: world,
  showPredators: world,
  onOrder: () => true,
  onOpenStore: noop,
  onHome: noop,
  onRefused: () => noop,
});

export function stubShelf(world = true): Map<string, string> {
  const kept = new Map([[MAP_MEMORY_KEY, JSON.stringify({ zone: 0, world })]]);
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
    },
  });
  return kept;
}

export const map = (world: boolean, more: Partial<ComponentProps<typeof MapView>> = {}): string =>
  renderToStaticMarkup(createElement(MapView, { ...mapProps(world), ...more }));
