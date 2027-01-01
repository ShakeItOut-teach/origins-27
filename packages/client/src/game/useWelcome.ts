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
      const shelf = deviceShelf();
      if (shelf === null) return;
      if (!greetsAtBirth(readWelcome(shelf), readTutorialMemory(shelf, state.tier))) return;
      saveWelcome(shelf, "due");
      setDue(true);
      guideDesk().begin();
    },
    answer: () => {
      saveWelcome(deviceShelf(), "answered");
      setDue(false);
    },
  };
}
