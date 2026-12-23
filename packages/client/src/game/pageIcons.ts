import type { RankingId } from "@o27/data";
import type { JournalTab } from "./journal";
import type { AlliancePart, Tab } from "./tabs";
import type { LineIconName } from "../ui/LineIcon";

export const TAB_ICONS: Readonly<Record<Tab, LineIconName>> = {
  cell: "cell",
  evolve: "evolve",
  map: "map",
  stories: "stories",
  season: "season",
  alliance: "members",
};

export const ALLIANCE_ICONS: Readonly<Record<AlliancePart, LineIconName>> = {
  news: "news",
  help: "ally",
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
  duel: "attack",
};

export const JOURNAL_ICONS: Readonly<Record<JournalTab, LineIconName>> = {
  all: "list",
  fights: "attack",
  harvests: "harvest",
};
