import { createPlayer, openHeroChests } from "@o27/core";
import { HEROES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { sceneOf } from "../ui/capsuleScene.fixture";
import { revealFor } from "../ui/reveals.fixture";
import type { Reveal } from "./heroReveal";
import { revealsOf } from "./heroReveal";
import { capsuleFact, revealFacts, revealLegend } from "./revealFacts";
import { translate } from "./text";

const SCENES: Readonly<Record<string, Reveal>> = {
  "un héros nouveau": revealFor("epic", "new"),
  "un héros déjà à vous": revealFor("epic", "double"),
  "des essences, héros inconnu": revealFor("epic", "cells"),
  "des essences, héros à vous": revealFor("epic", "cells", { known: true }),
  "des essences, héros à cinq étoiles": revealFor("epic", "cells", { known: true, full: true }),
  "des essences qui réunissent un héros": revealFor("epic", "formed"),
  "sans ambre, avant que les héros grandissent": revealFor("epic", "cells", { amber: 0 }),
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

describe("la légende dit ce que le nombre écrit veut dire (G-60, ADR 0185)", () => {
  const said = (reveal: Reveal): string | undefined =>
    revealLegend("fr", capsuleFact("fr", 1, 3, false), reveal).find(({ id }) => id === "heroCells")
      ?.text;

  it("sans jauge à l'écran, la légende dit des essences gagnées", () => {
    const gained = translate("fr", "legend.heroCellsGained");
    for (const reveal of [
      revealFor("epic", "double"),
      revealFor("epic", "cells", { known: true, full: true }),
      revealFor("epic", "cells", { known: true, gauged: false }),
      revealFor("epic", "formed"),
    ]) {
      expect(sceneOf(reveal)).not.toContain("essence-gauge");
      expect(said(reveal)).toBe(gained);
    }
    expect(sceneOf(revealFor("epic", "cells"))).toContain("essence-gauge");
    expect(said(revealFor("epic", "cells"))).toBe(translate("fr", "legend.heroCells"));
  });
});

describe("à l'ouverture, seul le garanti du 50e se dit (ADR 0175)", () => {
  function revealAt(ordinary: number, seed: number): Reveal {
    const born = createPlayer(seed, 0, 1000);
    const opened = HEROES.arrivalChests + ordinary - 1;
    const before = { ...born, heroes: { ...born.heroes, arrival: 0, chests: 1, opened } };
    const step = openHeroChests(before, 1);
    if ("error" in step) throw new Error(step.error);
    const [reveal] = revealsOf(step.events, before);
    if (reveal === undefined) throw new Error("coffre attendu");
    return reveal;
  }

  it.each(["fr", "en"] as const)(
    "%s : au 25e et au 75e, un héros sans pastille ni nom lu ; au 50e et au 100e, la pastille",
    (lang) => {
      for (const seed of [1, 2, 3, 4, 5]) {
        for (const [ordinary, told] of [
          [25, false],
          [50, true],
          [75, false],
          [100, true],
        ] as const) {
          const reveal = revealAt(ordinary, seed);
          expect(reveal.kind).toBe("new");
          const labels = revealFacts(lang, reveal).map(({ label }) => label);
          expect(labels.includes(translate(lang, "hero.guaranteedHit"))).toBe(told);
          expect(sceneOf(reveal).includes('data-icon="guaranteed"')).toBe(told);
          const named = revealLegend(lang, capsuleFact(lang, 1, 1, false), reveal);
          expect(named.some(({ id }) => id === "guaranteed")).toBe(told);
        }
      }
    },
  );
});
