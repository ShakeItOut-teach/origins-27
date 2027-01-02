import type { PlayerState } from "@o27/core";
import { useEffect, useState } from "react";
import { guideDesk } from "./guideDesk";
import { deviceShelf } from "./shelf";
import { readTutorialMemory } from "./tutorial";
import { arrivalChestOpened } from "./tutorialGoals";
import { greetsAtBirth, readWelcome, saveWelcome, stillDue } from "./welcome";

export interface WelcomeView {
  readonly due: boolean;
  readonly born: () => void;
  readonly answer: () => void;
}

const isNew = (state: PlayerState): boolean => {
  const shelf = deviceShelf();
  return shelf !== null && greetsAtBirth(readWelcome(shelf), readTutorialMemory(shelf, state.tier));
};

export function useWelcome(state: PlayerState): WelcomeView {
  const [due, setDue] = useState(() => stillDue(readWelcome(deviceShelf()), state));
  const opened = arrivalChestOpened(state);
  useEffect(() => {
    if (!opened || readWelcome(deviceShelf()) !== "due") return;
    saveWelcome(deviceShelf(), "answered");
    setDue(false);
  }, [opened]);
  return {
    due: due && !opened,
    born: () => {
      if (!isNew(state)) return;
      saveWelcome(deviceShelf(), "due");
      setDue(true);
      guideDesk().begin();
    },
    answer: () => {
      if (isNew(state)) guideDesk().begin();
      saveWelcome(deviceShelf(), "answered");
      setDue(false);
    },
  };
}
