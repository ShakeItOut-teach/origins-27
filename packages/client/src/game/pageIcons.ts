import type { ContestTheme, RankingId } from "@o27/data";
import type { AlliancePart, Tab } from "./tabs";
import type { LineIconName } from "../ui/LineIcon";

export const TAB_ICONS: Readonly<Record<Tab, LineIconName>> = {
  cell: "cell",
  evolve: "evolve",
  map: "map",
  stories: "stories",
  season: "season",
  alliance: "alliance",
};

export const ALLIANCE_ICONS: Readonly<Record<AlliancePart, LineIconName>> = {
  news: "news",
  help: "aid",
  techs: "techs",
  shop: "shop",
  politics: "politics",
  chat: "chat",
};

export const RANKING_ICONS: Readonly<Record<RankingId, LineIconName>> = {
  power: "power",
  cell: "cell",
  troops: "cells",
  loot: "loot",
  defense: "defense",
  duel: "clash",
};

export const CONTEST_ICONS: Readonly<Record<ContestTheme, LineIconName>> = {
  ...RANKING_ICONS,
  slain: "slain",
};
