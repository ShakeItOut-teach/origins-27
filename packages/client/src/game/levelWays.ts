import { createContext, useContext } from "react";
import type { OrganelleId } from "@o27/data";
import type { Place, Rubric, Tab } from "./tabs";

export interface LevelWays {
  readonly further: () => void;
  readonly go: (place: Place) => void;
}

const nowhere: LevelWays = { further: () => undefined, go: () => undefined };

export function levelWays(ways: {
  readonly go: (tab: Tab, rubric: Rubric | null) => void;
  readonly setSelected: (id: OrganelleId | null) => void;
  readonly setAdvancedOpen: (open: boolean) => void;
}): LevelWays {
  return {
    further: () => {
      ways.setSelected(null);
      ways.setAdvancedOpen(true);
    },
    go: (to) => {
      ways.setSelected(null);
      ways.go(to.tab, to.rubric);
    },
  };
}

export const LevelPaths = createContext<LevelWays>(nowhere);

export const useLevelPaths = (): LevelWays => useContext(LevelPaths);
