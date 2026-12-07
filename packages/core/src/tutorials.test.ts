import {
  TUTORIAL_IDS,
  TUTORIALS,
  TUTORIAL_REWARD,
  TUTORIAL_REWARD_FULL_AT,
  TUTORIAL_REWARD_STEP,
  UNLOCKS,
  tutorialChapter,
} from "@o27/data";
import type { TutorialId } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { applyOrder, createPlayer, deserializeState, MICRO, serializeState } from "./index";
import type { PlayerState } from "./index";
import { claimTutorial, tutorialLoot } from "./tutorials";

const T0 = 1_800_000_000_000;
const WORLD = { worldSeed: 27, slot: 4 };
const REWARD = TUTORIAL_REWARD;
/** Le chapitre des quêtes du jour : la récompense y est entière. */
const FULL = UNLOCKS.find((unlock) => unlock.ui.includes(TUTORIAL_REWARD_FULL_AT))?.tier ?? 0;

function chapter(id: TutorialId): number {
  const tutorial = TUTORIALS.find((entry) => entry.id === id);
  if (tutorial === undefined) throw new Error(id);
  return tutorialChapter(tutorial);
}

function player(tier = 0): PlayerState {
  return { ...createPlayer(7, T0, T0, WORLD), tier };
}

describe("la récompense des tutos (ADR 0070)", () => {
  it("le premier tuto donne quelques ATP, et seulement de l'ATP : les autres compteurs sont cachés", () => {
    const sugar = Math.floor(REWARD.sugar / TUTORIAL_REWARD_STEP ** (FULL - chapter("Harvest")));
    expect(sugar).toBeGreaterThan(0);
    expect(tutorialLoot("Harvest")).toEqual({ sugar, bricks: 0, proteins: 0 });
  });

  it("au chapitre des quêtes du jour, elle est entière, avec les trois ressources", () => {
    expect(chapter("Chest")).toBe(FULL);
    expect(tutorialLoot("Chest")).toEqual(REWARD);
    expect(tutorialLoot("Museum")).toEqual(REWARD);
  });

  it("elle grandit avec le chapitre, sans jamais baisser", () => {
    const byChapter = [...TUTORIAL_IDS].sort((a, b) => chapter(a) - chapter(b));
    for (const [index, id] of byChapter.entries()) {
      const previous = byChapter[index - 1];
      if (previous === undefined) continue;
      expect(tutorialLoot(id).sugar).toBeGreaterThanOrEqual(tutorialLoot(previous).sugar);
      expect(tutorialLoot(id).bricks).toBeGreaterThanOrEqual(tutorialLoot(previous).bricks);
    }
  });

  it("réclamée par un ordre, elle entre dans la réserve et se raconte", () => {
    const state = player();
    const result = applyOrder(state, { type: "claimTutorial", tutorial: "Harvest" }, T0);
    if (!result.ok) throw new Error(result.error);
    const loot = tutorialLoot("Harvest");
    expect(result.state.resources.sugar).toBe(state.resources.sugar + loot.sugar * MICRO);
    expect(result.state.resources.bricks).toBe(state.resources.bricks);
    expect(result.state.tutorialRewards).toEqual(["Harvest"]);
    expect(result.events).toContainEqual({
      type: "tutorialRewarded",
      at: T0,
      tutorial: "Harvest",
      loot,
    });
  });

  it("une seule fois par tuto : rejouer ne rapporte plus rien", () => {
    const once = claimTutorial(player(), "Harvest");
    if ("error" in once) throw new Error(once.error);
    expect(claimTutorial(once.state, "Harvest")).toEqual({ error: "alreadyClaimed" });
  });

  it("un tuto d'un chapitre pas encore ouvert est refusé", () => {
    expect(claimTutorial(player(chapter("Hunt") - 1), "Hunt")).toEqual({ error: "locked" });
    expect(applyOrder(player(), { type: "claimTutorial", tutorial: "Hunt" }, T0)).toEqual({
      ok: false,
      error: "locked",
    });
  });

  it("chaque tuto ouvert rapporte au plus la récompense, jamais de ressource négative", () => {
    fc.assert(
      fc.property(fc.constantFrom(...TUTORIAL_IDS), (id) => {
        const state = player(chapter(id));
        const result = claimTutorial(state, id);
        if ("error" in result) return false;
        const loot = tutorialLoot(id);
        return (
          loot.sugar > 0 &&
          loot.sugar <= REWARD.sugar &&
          loot.bricks >= 0 &&
          loot.bricks <= REWARD.bricks &&
          loot.proteins >= 0 &&
          loot.proteins <= REWARD.proteins &&
          result.state.resources.bricks === state.resources.bricks + loot.bricks * MICRO
        );
      }),
    );
  });
});

describe("la sauvegarde des tutos récompensés", () => {
  it("se relit à l'identique", () => {
    const once = claimTutorial(player(), "Harvest");
    if ("error" in once) throw new Error(once.error);
    const text = serializeState(once.state);
    expect(deserializeState(text, WORLD)).toEqual(once.state);
    expect(serializeState(deserializeState(text, WORLD))).toBe(text);
  });

  it("une partie sans récompense s'écrit comme avant, et se relit avec une liste vide", () => {
    const text = serializeState(player());
    expect(text).not.toContain("tutorialRewards");
    expect(deserializeState(text, WORLD).tutorialRewards).toEqual([]);
  });

  it("un tuto inconnu dans la sauvegarde est refusé (B-20)", () => {
    const raw: unknown = JSON.parse(serializeState(player()));
    const broken = JSON.stringify({
      ...(typeof raw === "object" ? raw : {}),
      tutorialRewards: ["Nope"],
    });
    expect(() => deserializeState(broken, WORLD)).toThrow(TypeError);
  });
});
