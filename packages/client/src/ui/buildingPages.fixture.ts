import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ALLIANCE_TECH_IDS, ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { createElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { buildingPage } from "../game/buildingHomes";
import type { Place } from "../game/tabs";
import { Stock } from "./Stock";
import { TabPages } from "./TabPages";

const nothing = (): void => undefined;

export function pagePlayer(more: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, 0, 1000, { worldSeed: 3, slot: 4 });
  const rich = 900_000 * MICRO;
  return {
    ...base,
    tier: 12,
    organelles: { ...base.organelles, nucleus: 9, wall: 3, plasmid: 1 },
    resources: { sugar: rich, bricks: rich, proteins: rich },
    ...more,
  };
}

export function allied(state: PlayerState): PlayerState {
  const tech = Object.fromEntries(ALLIANCE_TECH_IDS.map((id) => [id, 0]));
  return {
    ...state,
    alliance: {
      ...{ banner: "aby", freeUntil: 0, points: 0, credits: 0, day: 0, donations: 0, helped: 0 },
      donationCredits: 0,
      ...{ gift: false, tech, recommended: null, syncedAt: 0 },
    },
  } as PlayerState;
}

export function tabPage(
  place: Place,
  arrival: OrganelleId | null,
  state: PlayerState = pagePlayer(),
): string {
  const none: ReactNode = null;
  const stock = createElement(Stock, {
    ...{ state, lang: "fr", open: true, anchor: { current: null } },
    store: { onEvents: () => nothing },
    ...{ onFresh: nothing, onOpenChest: nothing, onOrder: () => undefined },
  });
  return renderToStaticMarkup(
    createElement(TabPages, {
      ...{ state, lang: "fr", place, arrival, community: null },
      isNew: () => true,
      waiting: {},
      onRubric: nothing,
      onScene: nothing,
      news: { pending: false },
      announcing: false,
      feeds: { news: none, chat: none },
      incoming: none,
      onOrder: () => true,
      send: () => ({ ok: false as const, error: "locked" as const }),
      onOpenStore: nothing,
      onChests: nothing,
      onOpenOrganelle: nothing,
      stock: place.rubric === "stock" ? stock : none,
    }),
  );
}

export const housed: PlayerState = allied(
  pagePlayer({
    organelles: {
      ...pagePlayer().organelles,
      ...{ vacuole: 3, reticulum: 3, plasmid: 3, symbiosome: 3 },
    },
  }),
);

export function buildingPages(): readonly (readonly [OrganelleId, Place])[] {
  const context = { tier: housed.tier, inAlliance: true };
  const pages = ORGANELLE_IDS.flatMap((id) => {
    const place = buildingPage(id, housed.organelles[id], context);
    return place === null ? [] : [[id, place] as const];
  });
  return [...pages, ["plasmid", { tab: "evolve", rubric: "genes" }]];
}
