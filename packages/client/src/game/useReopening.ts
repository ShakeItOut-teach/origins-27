import { useState } from "react";
import type { KeptDesk } from "./keptDesk";
import type { KeptGame, Reopening } from "./keptGames";

export type ReopeningView = "ready" | "opening" | Exclude<Reopening, "opened">;

export function useReopening({ games, onOpened }: KeptDesk): {
  readonly view: ReopeningView;
  readonly open: (game: KeptGame) => void;
} {
  const [view, setView] = useState<ReopeningView>("ready");
  const open = (game: KeptGame): void => {
    setView("opening");
    void games.reopen(game).then((outcome) => {
      if (outcome === "opened") onOpened();
      else setView(outcome);
    });
  };
  return { view, open };
}
