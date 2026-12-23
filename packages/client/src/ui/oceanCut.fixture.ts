import { createPlayer, DAY_MS } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { OceanCut } from "./OceanCut";

const SEASON = 1_800_000_000_000;
const noop = (): void => undefined;

export const state: PlayerState = {
  ...createPlayer(7, SEASON, SEASON + 5 * DAY_MS, { worldSeed: 27, slot: 4 }),
  tier: 9,
};

export const cutProps = (world: boolean, hidden: boolean): ComponentProps<typeof OceanCut> => ({
  hidden,
  state,
  lang: "fr",
  showPrey: true,
  showWorld: world,
  showPredators: world,
  onOrder: () => true,
  onOpenStore: noop,
  onHome: noop,
});

export const cut = (world: boolean, hidden = false): string =>
  renderToStaticMarkup(createElement(OceanCut, cutProps(world, hidden)));
