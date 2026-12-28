import { useEffect, useRef, useState } from "react";
import type { KeptDesk } from "./keptDesk";
import type { KeptGame, Reopening } from "./keptGames";

export type ReopeningView = "ready" | "opening" | Exclude<Reopening, "opened" | "left">;

export function useReopening({ games, onOpened }: KeptDesk): {
  readonly view: ReopeningView;
  readonly open: (game: KeptGame) => void;
} {
  const [view, setView] = useState<ReopeningView>("ready");
  const isHere = useRef(false);
  useEffect(() => {
    isHere.current = true;
    return () => {
      isHere.current = false;
    };
  }, []);
  const open = (game: KeptGame): void => {
    setView("opening");
    void games
      .reopen(game, () => isHere.current)
      .then((outcome) => {
        if (outcome === "opened") onOpened(game);
        else if (outcome !== "left") setView(outcome);
      });
  };
  return { view, open };
}
