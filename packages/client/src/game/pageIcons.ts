import type { RankingId } from "@o27/data";
import type { JournalTab } from "./journal";
import type { LineIconName } from "../ui/LineIcon";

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
