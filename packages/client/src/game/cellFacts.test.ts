import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { costFacts, doneAtFact, durationFact, nextStepFact, organelleFact } from "./cellFacts";
import { cellLegend } from "./cellLegend";
import type { Fact } from "./facts";

/**
 * La Cellule en icônes et en chiffres (G-60) : à l'écran, rien qu'une gravure, une icône, un
 * chiffre, une heure ; la phrase d'avant gardée pour les lecteurs d'écran ; une légende qui nomme
 * chaque icône vue, une fois, et aucune autre.
 */
const ZONE = "Europe/Paris";
const NOW = Date.UTC(2026, 11, 7, 9, 0);
const MINUTE = 60_000;

/** Ce qui s'écrit à l'écran : jamais un mot, des chiffres, une unité courte, une heure. */
const shown = (fact: Fact): string[] =>
  fact.parts.flatMap((part) => [part.text, part.name].filter((text) => text !== undefined));
const NUMBER = /^([\d\s\u00A0\u202F.,:]|min|h|j|s|d)*$/;

function queued(): PlayerState {
  const base = createPlayer(7, NOW - 86_400_000, NOW);
  return {
    ...base,
    tier: 4,
    organelles: { ...base.organelles, mitochondrion: 3, vacuole: 6, nucleus: 4 },
    construction: {
      organelle: "mitochondrion",
      toLevel: 4,
      endsAt: NOW + 30 * MINUTE,
      helped: false,
    },
    buildQueue: [
      { organelle: "vacuole", toLevel: 7, paid: { sugar: 1200 * MICRO, bricks: 300 * MICRO } },
    ],
  };
}

describe("la Cellule en icônes (G-60)", () => {
  it("un organite : sa gravure et son niveau en pilule, son nom à voix haute", () => {
    const fact = organelleFact("fr", "vacuole", 7);
    expect(fact.parts).toEqual([{ icon: { kind: "organelle", id: "vacuole" }, level: 7 }]);
    expect(fact.label).toBe("Vacuole, niveau 7");
    expect(shown(fact)).toEqual([]);
  });

  it("une durée : le chronomètre ; l'heure de fin : le cadran ; jamais un mot à l'écran", () => {
    const duration = durationFact("fr", 65 * MINUTE);
    expect(duration.parts[0]?.icon).toEqual({ kind: "line", name: "time" });
    expect(duration.label).toBe(`Durée\u00A0: ${duration.parts[0]?.text ?? ""}`);
    const done = doneAtFact("fr", NOW + 30 * MINUTE, NOW, ZONE);
    expect(done.parts).toEqual([{ icon: { kind: "line", name: "clock" }, text: "10:30" }]);
    expect(done.label).toBe("Fin vers 10:30");
    for (const fact of [duration, done]) {
      for (const text of shown(fact)) expect(text).toMatch(NUMBER);
    }
    expect(durationFact("en", 65 * MINUTE).label).toMatch(/^Duration: /);
  });

  it("un prix : le signe de chaque ressource payée, son chiffre ; rien pour ce qui ne coûte rien", () => {
    const facts = costFacts("fr", { sugar: 1200 * MICRO, bricks: 0, proteins: 40 * MICRO });
    expect(facts.map((fact) => fact.parts[0]?.icon)).toEqual([
      { kind: "line", name: "sugar" },
      { kind: "line", name: "proteins" },
    ]);
    expect(facts[1]?.parts[0]?.text).toBe("40");
    expect(facts[1]?.label).toMatch(/\u00A0: 40$/);
  });

  it("le prochain pas : bâtir (le marteau), ou monter (le double chevron) et le niveau visé", () => {
    const build = nextStepFact("fr", { id: "ribosome", toLevel: 1, build: true });
    expect(build.parts).toEqual([{ icon: { kind: "line", name: "build" } }]);
    expect(build.label).toBe("Prochain pas\u00A0: Construire\u00A0: Réticulum lisse");
    const up = nextStepFact("fr", { id: "vacuole", toLevel: 3, build: false });
    expect(up.parts).toEqual([{ icon: { kind: "line", name: "levelUp" }, level: 3 }]);
    expect(up.label).toBe("Prochain pas\u00A0: Améliorer\u00A0: Vacuole, niveau 3");
    expect(nextStepFact("en", { id: "vacuole", toLevel: 3, build: false }).label).toBe(
      "Next step: Upgrade: Vacuole, level 3",
    );
  });
});

describe("la légende du « ? » de la Cellule", () => {
  it("nomme chaque icône vue, une fois, et le niveau en dernier", () => {
    const entries = cellLegend(queued(), "fr");
    const ids = entries.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(
      expect.arrayContaining(["queue", "organelle-vacuole", "sugar", "bricks", "time", "clock"]),
    );
    expect(ids).toContain("remove");
    expect(ids.at(-1)).toBe("level");
    expect(entries.find((entry) => entry.id === "clock")?.text).toBe("Heure de fin");
    expect(entries.find((entry) => entry.id === "organelle-vacuole")?.text).toBe("Vacuole");
  });

  it("et aucune autre : sans file, ni la file, ni le bouton qui la retire, ni l'heure de fin", () => {
    const state = { ...queued(), buildQueue: [] };
    const ids = cellLegend(state, "fr").map((entry) => entry.id);
    for (const absent of ["queue", "remove", "clock", "time"]) expect(ids).not.toContain(absent);
    expect(ids).toContain("level");
  });
});
