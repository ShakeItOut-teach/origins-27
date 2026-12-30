import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import {
  buildLeft,
  costFacts,
  doneAtFact,
  durationFact,
  nextStepFact,
  organelleFact,
  organelleNamed,
  queuedLevels,
  slotSpoken,
  spokenLeft,
} from "./cellFacts";
import { cellLegend, queueLegend } from "./cellLegend";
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
      durationMs: 30 * MINUTE,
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
  it("nomme chaque icône vue, une fois, et le niveau en dernier ; ce que montre la fiche de la file reste à la fiche (ADR 0179)", () => {
    const ids = cellLegend(queued(), "fr").map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("queue");
    expect(ids.at(-1)).toBe("level");
    for (const sheet of ["organelle-vacuole", "remove", "clock", "time"])
      expect(ids).not.toContain(sheet);
  });

  it("dans la fiche de la file, il nomme les organites, les coûts, la durée, l'heure et le bouton qui retire", () => {
    const entries = queueLegend(queued(), "fr");
    const ids = entries.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(
      expect.arrayContaining([
        "queue",
        "organelle-vacuole",
        "sugar",
        "bricks",
        "time",
        "clock",
        "remove",
        "level",
      ]),
    );
    expect(entries.find((entry) => entry.id === "clock")?.text).toBe("Heure de fin");
    expect(entries.find((entry) => entry.id === "organelle-vacuole")?.text).toBe("Vacuole");
  });

  it("et aucune autre : sans chantier ni file, pas d'icône de file", () => {
    const state = { ...queued(), buildQueue: [], construction: null };
    const ids = cellLegend(state, "fr").map((entry) => entry.id);
    expect(ids).not.toContain("queue");
    expect(ids).toContain("level");
  });

  it("un chantier qui avance, rien n'attendant : la file a son bouton, donc son icône", () => {
    const ids = cellLegend({ ...queued(), buildQueue: [] }, "fr").map((entry) => entry.id);
    expect(ids).toContain("queue");
  });
});

describe("la légende du « ? » : les pastilles d'attente", () => {
  it("nomme la pastille d'un organite tant que quelque chose attend, et seulement alors", () => {
    const waiting = {
      chests: { count: 3, tone: "reward" },
      stock: { count: 1, tone: "alert" },
      defense: { count: 1, tone: "alert" },
    } as const;
    for (const table of [false, true]) {
      const entries = cellLegend(queued(), "fr", table, waiting);
      const marks = entries.filter((entry) => entry.id.startsWith("waiting-"));
      expect(marks.map((entry) => entry.text)).toEqual([
        "Vacuole, 1 en attente",
        "Symbiosome, 3 à prendre",
      ]);
      expect(marks.map((entry) => [entry.look, entry.mark])).toEqual([
        ["wait-badge", "1"],
        ["wait-dot on-legend", ""],
      ]);
      expect(entries.at(-1)?.id).toBe("level");
      const none = cellLegend(queued(), "fr", table);
      expect(none.some((entry) => entry.id.startsWith("waiting-"))).toBe(false);
      expect(entries).toHaveLength(none.length + 2);
    }
  });
});

describe("la légende du « ? » sous le tableau", () => {
  const rich = (): PlayerState => ({
    ...queued(),
    resources: { sugar: 900_000 * MICRO, bricks: 900_000 * MICRO, proteins: 900_000 * MICRO },
  });

  it("nomme le « + » de ce qui est possible maintenant, juste avant le niveau", () => {
    const entries = cellLegend(rich(), "fr", true);
    const ready = entries.find((entry) => entry.id === "ready");
    expect(ready?.mark).toBe("+");
    expect(ready?.text).toMatch(/^Possible maintenant/);
    expect(entries.map((entry) => entry.id).slice(-2)).toEqual(["ready", "level"]);
  });

  it("sur la lame, ou quand rien n'est possible, pas de « + » dans la légende", () => {
    expect(cellLegend(rich(), "fr", false).map((entry) => entry.id)).not.toContain("ready");
    const poor = { ...queued(), resources: { sugar: 0, bricks: 0, proteins: 0 } };
    expect(cellLegend(poor, "fr", true).map((entry) => entry.id)).not.toContain("ready");
  });
});

describe("un organite à voix haute, dit à un seul endroit (F-02)", () => {
  it("son nom et son niveau, ou qu'il est à construire", () => {
    expect(organelleNamed("fr", "mitochondrion", 4)).toBe("Mitochondrie, niveau 4");
    expect(organelleNamed("fr", "mitochondrion", 0)).toMatch(/^Mitochondrie/);
    expect(organelleNamed("fr", "mitochondrion", 0)).not.toContain("niveau");
  });

  it("et ses chantiers en file, s'il en a", () => {
    const slot = { id: "nucleus", level: 2, queued: 0 } as const;
    expect(slotSpoken("fr", slot)).toBe(organelleNamed("fr", "nucleus", 2));
    expect(slotSpoken("fr", { ...slot, queued: 2 })).toContain(organelleNamed("fr", "nucleus", 2));
    expect(slotSpoken("fr", { ...slot, queued: 2 })).not.toBe(organelleNamed("fr", "nucleus", 2));
  });

  it("en chantier, le temps qui reste, puis la file", () => {
    const slot = { id: "nucleus", level: 2, queued: 1 } as const;
    expect(slotSpoken("fr", slot, "12 min")).toBe("Noyau, niveau 2, fini dans 12 min, 1 en file");
    expect(slotSpoken("en", slot, "12 min")).toBe("Nucleus, level 2, done in 12 min, 1 queued");
    expect(slotSpoken("fr", slot, null)).toBe("Noyau, niveau 2, 1 en file");
  });

  it("le minuteur d'un chantier, d'une seule unité, s'il se montre à ce palier", () => {
    const now = NOW;
    expect(buildLeft("fr", { endsAt: null }, now, true)).toBeNull();
    expect(buildLeft("fr", { endsAt: now + 90_000 }, now, false)).toBeNull();
    expect(buildLeft("fr", { endsAt: now + 90_000 }, now, true)).toBe("2 min");
    expect(buildLeft("fr", { endsAt: now + 45_000 }, now, true)).toBe("45 s");
  });

  it("à voix haute, jamais sous la minute : le nom du bouton ne change pas chaque seconde (F-11)", () => {
    const now = NOW;
    expect(spokenLeft("fr", { endsAt: null }, now, true)).toBeNull();
    expect(spokenLeft("fr", { endsAt: now + 90_000 }, now, false)).toBeNull();
    expect(spokenLeft("fr", { endsAt: now + 90_000 }, now, true)).toBe("2 min");
    const at45 = spokenLeft("fr", { endsAt: now + 45_000 }, now, true);
    expect(at45).toBe("1 min");
    expect(spokenLeft("fr", { endsAt: now + 44_000 }, now, true)).toBe(at45);
    expect(spokenLeft("fr", { endsAt: now + 1_000 }, now, true)).toBe(at45);
  });

  it("les niveaux de la file, pour cet organite seulement, dans l'ordre", () => {
    const base = createPlayer(3, NOW - 86_400_000, NOW);
    const paid = { sugar: 0, bricks: 0 };
    const state: PlayerState = {
      ...base,
      buildQueue: [
        { organelle: "nucleus", toLevel: 3, paid },
        { organelle: "mitochondrion", toLevel: 2, paid },
        { organelle: "nucleus", toLevel: 4, paid },
      ],
    };
    expect(queuedLevels(state, "nucleus")).toEqual([3, 4]);
    expect(queuedLevels(state, "wall")).toEqual([]);
  });
});
