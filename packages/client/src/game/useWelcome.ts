import type { PlayerState } from "@o27/core";
import { useState } from "react";
import { deviceShelf } from "./shelf";
import { readTutorialMemory } from "./tutorial";
import { greetsAtBirth, readWelcome, saveWelcome, stillDue } from "./welcome";
import type { WelcomeAnswer } from "./welcome";

export interface WelcomeView {
  readonly due: boolean;
  readonly born: () => void;
  readonly answer: (answer: WelcomeAnswer) => void;
}

export function useWelcome(state: PlayerState): WelcomeView {
  const [due, setDue] = useState(() => stillDue(readWelcome(deviceShelf()), state));
  return {
    due: due && stillDue("due", state),
    born: () => {
      const shelf = deviceShelf();
      if (shelf === null) return;
      if (!greetsAtBirth(readWelcome(shelf), readTutorialMemory(shelf, state.tier))) return;
      saveWelcome(shelf, "due");
      setDue(true);
    },
    answer: (answer) => {
      saveWelcome(deviceShelf(), answer);
      setDue(false);
    },
  };
}
