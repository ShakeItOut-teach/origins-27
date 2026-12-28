import { createContext } from "react";
import { forgetArrival } from "./arrival";
import type { KeptGame, KeptGames } from "./keptGames";
import { readPending } from "./newAddress";
import { saveReportsSeen } from "./reports-seen";
import type { SessionStorage } from "./session";
import { SAVE_KEY } from "./store";

export interface KeptDesk {
  readonly games: KeptGames;
  readonly onOpened: (game: KeptGame) => void;
}

export const Kept = createContext<KeptDesk | null>(null);

const NONE: readonly KeptGame[] = [];

export const offeredOf = (games: KeptGames, storage: SessionStorage): KeptGames => ({
  ...games,
  list: () => (readPending(storage) === null ? games.list() : NONE),
});

export function comeBackTo(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem">,
  { since }: Pick<KeptGame, "since">,
): void {
  storage.removeItem(SAVE_KEY);
  forgetArrival(storage);
  saveReportsSeen(storage, since);
}
