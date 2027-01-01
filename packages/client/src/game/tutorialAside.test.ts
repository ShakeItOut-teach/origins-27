import { createPlayer } from "@o27/core";
import { describe, expect, it } from "vitest";
import { startTutorial } from "./tutorial";
import type { TutorialMemory } from "./tutorial";
import { ASIDE_MS, isAside, setAside } from "./tutorialAside";
import type { Asides } from "./tutorialAside";
import { tutorialTimely } from "./tutorialGoals";
import { openSession } from "./tutorialRun";

const MEMORY: TutorialMemory = { done: new Set(), skipped: new Set() };
const NOW = 1_800_000_000_000;

describe("un tuto ne montre jamais longtemps un bouton éteint", () => {
  it("« Espionner » attend une sonde : le Récepteur tout neuf n’en a aucune", () => {
    const fresh = createPlayer(7, 0, NOW);
    const state = { ...fresh, organelles: { ...fresh.organelles, receptor: 2 } };
    expect(tutorialTimely("Spy", { ...state, spies: 0, spiesAt: NOW })).toBe(false);
    expect(tutorialTimely("Spy", { ...state, spies: 1, spiesAt: NOW })).toBe(true);
  });

  it("mis de côté : il s’arrête sans être fini ni passé, puis peut revenir", () => {
    const asides: Asides = new Map();
    const session = { ...openSession(MEMORY, NOW), running: startTutorial("Spy", NOW) };
    const move = setAside(session, asides, NOW);
    expect(move.session.running).toBeNull();
    expect(move.session.memory).toBe(MEMORY);
    expect(move.save).toBe(false);
    expect(isAside(asides, "Spy", NOW)).toBe(true);
    expect(isAside(asides, "Attack", NOW)).toBe(false);
    expect(isAside(asides, "Spy", NOW + ASIDE_MS)).toBe(false);
  });

  it("sans tuto en cours, rien ne change", () => {
    const session = openSession(MEMORY, NOW);
    expect(setAside(session, new Map(), NOW).session).toBe(session);
  });
});
