import type { PlayerState } from "@o27/core";
import { useCallback, useEffect, useState } from "react";
import { guideDesk } from "./guideDesk";
import { deviceShelf } from "./shelf";
import { readTutorialMemory } from "./tutorial";
import { arrivalChestOpened } from "./tutorialGoals";
import { greetsAtBirth, readWelcome, saveWelcome, stillDue } from "./welcome";
import type { WelcomeState } from "./welcome";

export interface WelcomeView {
  readonly due: boolean;
  readonly born: () => void;
  readonly answer: () => void;
  readonly refused: boolean;
  readonly again: (yes: boolean) => void;
}

const refusedIn = (state: PlayerState): boolean => {
  const shelf = deviceShelf();
  return shelf !== null && readTutorialMemory(shelf, state.tier).refused === true;
};

const isNew = (state: PlayerState): boolean => {
  const shelf = deviceShelf();
  return shelf !== null && greetsAtBirth(readWelcome(shelf), readTutorialMemory(shelf, state.tier));
};

export function useWelcome(state: PlayerState): WelcomeView {
  const [saved, setSaved] = useState(() => readWelcome(deviceShelf()));
  const keep = useCallback((next: WelcomeState): void => {
    saveWelcome(deviceShelf(), next);
    setSaved(next);
  }, []);
  const opened = arrivalChestOpened(state);
  useEffect(() => {
    if (!opened || readWelcome(deviceShelf()) !== "due") return;
    keep("answered");
  }, [opened, keep]);
  return {
    due: stillDue(saved, state),
    refused: saved === "refused",
    born: () => {
      if (!isNew(state)) return;
      keep("due");
      guideDesk().begin();
    },
    answer: () => {
      if (isNew(state)) guideDesk().begin();
      keep(refusedIn(state) ? "refused" : "answered");
    },
    again: (yes) => {
      keep("answered");
      if (yes) guideDesk().begin();
    },
  };
}
