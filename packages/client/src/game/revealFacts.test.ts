import { HEROES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { sceneOf } from "../ui/capsuleScene.fixture";
import { revealFor } from "../ui/reveals.fixture";
import type { Reveal } from "./heroReveal";
import { capsuleFact, revealLegend } from "./revealFacts";

const SCENES: Readonly<Record<string, Reveal>> = {
  "un héros nouveau": revealFor("epic", "new"),
  "une étoile": revealFor("epic", "star"),
  "de l'ambre": revealFor("epic", "amber"),
  "des essences, héros inconnu": revealFor("epic", "cells"),
  "des essences, héros à vous": revealFor("epic", "cells", { known: true }),
  "des essences qui réunissent un héros": revealFor("epic", "formed"),
  "des essences qui font une étoile": revealFor("epic", "formed", { stars: 1, known: true }),
  "des essences changées en ambre": revealFor("epic", "formed", {
    stars: HEROES.maxStars,
    amber: 30,
    known: true,
  }),
  "un coffre garanti": revealFor("epic", "new", { guaranteed: true, boosts: 0 }),
};

describe("la légende d'une capsule ouverte (G-60, ADR 0166)", () => {
  it.each(Object.entries(SCENES))(
    "la légende d'une capsule ouverte nomme chaque icône de la scène, et aucune autre : %s",
    (_, reveal) => {
      const shown = [...sceneOf(reveal).matchAll(/data-icon="(\w+)"/g)].map(([, icon]) => icon);
      const named = revealLegend("fr", capsuleFact("fr", 1, 3, false), reveal);
      expect(shown.length).toBeGreaterThan(0);
      expect(new Set(named.map(({ id }) => id))).toEqual(new Set(["chest", ...shown]));
      expect(named.every(({ text }) => text.length > 0)).toBe(true);
    },
  );
});
