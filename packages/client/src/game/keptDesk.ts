import { createContext } from "react";
import { forgetArrival } from "./arrival";
import type { KeptGame, KeptGames } from "./keptGames";
import { saveReportsSeen } from "./reports-seen";
import { SAVE_KEY } from "./store";

export interface KeptDesk {
  readonly games: KeptGames;
  readonly onOpened: (game: KeptGame) => void;
}

export const Kept = createContext<KeptDesk | null>(null);

const NONE: readonly KeptGame[] = [];

export const offeredOf = (games: KeptGames): KeptGames => ({
  ...games,
  list: () => (games.canReopen() ? games.list() : NONE),
});

export function comeBackTo(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem">,
  { since }: Pick<KeptGame, "since">,
): void {
  storage.removeItem(SAVE_KEY);
  forgetArrival(storage);
  saveReportsSeen(storage, since);
}
