import { createContext, useContext } from "react";
import type { Place } from "./tabs";

export interface LevelWays {
  readonly further: () => void;
  readonly go: (place: Place) => void;
}

const nowhere: LevelWays = { further: () => undefined, go: () => undefined };

export const LevelPaths = createContext<LevelWays>(nowhere);

export const useLevelPaths = (): LevelWays => useContext(LevelPaths);
