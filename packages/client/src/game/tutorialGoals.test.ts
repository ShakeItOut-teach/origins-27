import { describe, expect, it } from "vitest";
import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { tutorialGoal } from "./tutorialGoals";

const base = createPlayer(1, 0, 1000);
const building = (state: PlayerState, organelle: "ribosome" | "nucleus"): PlayerState => ({
  ...state,
  construction: { organelle, toLevel: 1, endsAt: 5000, helped: false },
});

describe("le but d'un tuto, lu dans la partie", () => {
  it("« Bâtir le Réticulum » : atteint dès qu'il est en chantier, en file ou bâti", () => {
    expect(tutorialGoal("Bricks", base)).toBe(false);
    expect(tutorialGoal("Bricks", building(base, "ribosome"))).toBe(true);
    expect(
      tutorialGoal("Bricks", {
        ...base,
        buildQueue: [{ organelle: "ribosome", toLevel: 1, paid: { sugar: 0, bricks: 0 } }],
      }),
    ).toBe(true);
    expect(
      tutorialGoal("Bricks", { ...base, organelles: { ...base.organelles, ribosome: 1 } }),
    ).toBe(true);
    // Un autre chantier n'est pas le sien.
    expect(tutorialGoal("Bricks", building(base, "nucleus"))).toBe(false);
  });

  it("« Monter le Noyau » : le Noyau de départ (niveau 1) ne compte pas", () => {
    expect(base.organelles.nucleus).toBe(1);
    expect(tutorialGoal("Nucleus", base)).toBe(false);
    expect(tutorialGoal("Nucleus", building(base, "nucleus"))).toBe(true);
    expect(
      tutorialGoal("Nucleus", { ...base, organelles: { ...base.organelles, nucleus: 2 } }),
    ).toBe(true);
  });

  it("« Envoyer une récolte » : une expédition en route, ou une déjà rentrée", () => {
    expect(tutorialGoal("Expedition", base)).toBe(false);
    expect(
      tutorialGoal("Expedition", { ...base, counters: { ...base.counters, mapHarvests: 1 } }),
    ).toBe(true);
  });

  it("un tuto dont le but ne se lit pas dans la partie : rien", () => {
    expect(tutorialGoal("Harvest", base)).toBeNull();
    expect(tutorialGoal("Calendar", base)).toBeNull();
  });
});
