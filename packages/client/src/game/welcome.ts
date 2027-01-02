import type { PlayerState } from "@o27/core";
import { readJson, writeJson } from "./shelf";
import type { Shelf } from "./shelf";
import type { TutorialMemory } from "./tutorial";
import { arrivalChestOpened } from "./tutorialGoals";

export const WELCOME_KEY = "o27.accueil.v1";

export const WELCOME_STATES = ["due", "refused", "answered"] as const;
export type WelcomeState = (typeof WELCOME_STATES)[number];

export function readWelcome(shelf: Shelf | null): WelcomeState | null {
  const saved = readJson(shelf, WELCOME_KEY);
  return WELCOME_STATES.find((state) => state === saved) ?? null;
}

export function saveWelcome(shelf: Shelf | null, state: WelcomeState): boolean {
  return writeJson(shelf, WELCOME_KEY, state);
}

export function greetsAtBirth(saved: WelcomeState | null, memory: TutorialMemory): boolean {
  const met = memory.done.size + memory.skipped.size + (memory.known?.size ?? 0);
  return (saved ?? "due") === "due" && met === 0 && memory.refused !== true;
}

export function stillDue(saved: WelcomeState | null, state: Pick<PlayerState, "heroes">): boolean {
  return saved === "due" && !arrivalChestOpened(state);
}
