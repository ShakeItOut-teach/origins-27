import { createContext } from "react";
import type { KeptGames } from "./keptGames";

export interface KeptDesk {
  readonly games: KeptGames;
  readonly onOpened: () => void;
}

export const Kept = createContext<KeptDesk | null>(null);
