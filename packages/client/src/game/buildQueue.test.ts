import { MICRO, createPlayer, queueSchedule } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { queueLines } from "./buildQueue";
import { formatAmount } from "./text";

/**
 * La file des chantiers, lue par le joueur (demande du propriétaire, 13/12/2026) : pour chaque
 * chantier qui attend, son rang, l'organite et le niveau visé, ce qu'il a coûté, sa durée et
 * l'heure de fin prévue ; seul le dernier se retire, et son prix est rendu.
 */
const ZONE = "Europe/Paris";
// Le lundi 7 décembre 2026, 10 h 00 à Paris.
const NOW = Date.UTC(2026, 11, 7, 9, 0);
const MINUTE = 60_000;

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
      { organelle: "mitochondrion", toLevel: 5, paid: { sugar: 2500 * MICRO, bricks: 0 } },
    ],
  };
}

describe("les lignes de la file des chantiers", () => {
  it("rien quand rien n'attend", () => {
    expect(queueLines(createPlayer(7, 0, 1000), "fr", ZONE)).toEqual([]);
  });

  it("chaque chantier, dans l'ordre : rang, organite, niveau visé, coût, en icônes (G-60)", () => {
    const lines = queueLines(queued(), "fr", ZONE);
    expect(lines.map((line) => [line.rank, line.organelle, line.what.parts])).toEqual([
      ["1", "vacuole", [{ icon: { kind: "organelle", id: "vacuole" }, level: 7 }]],
      ["2", "mitochondrion", [{ icon: { kind: "organelle", id: "mitochondrion" }, level: 5 }]],
    ]);
    // La phrase d'avant reste pour les lecteurs d'écran.
    expect(lines[0]?.what.label).toBe("Vacuole, vers le niveau 7");
    expect(lines[0]?.costs.map((cost) => cost.parts)).toEqual([
      [{ icon: { kind: "line", name: "sugar" }, text: formatAmount(1200 * MICRO, "fr") }],
      [{ icon: { kind: "line", name: "bricks" }, text: "300" }],
    ]);
    expect(lines[0]?.costs[1]?.label).toBe("Lipides\u00A0: 300");
    // Ce qui n'a rien coûté ne se montre pas.
    expect(lines[1]?.costs.map((cost) => cost.parts[0]?.icon)).toEqual([
      { kind: "line", name: "sugar" },
    ]);
  });

  it("sa durée et l'heure de fin prévue, celles que le moteur prévoit", () => {
    const state = queued();
    const plan = queueSchedule(state);
    const lines = queueLines(state, "fr", ZONE);
    expect(plan[0]?.startsAt).toBe(NOW + 30 * MINUTE);
    const end = new Intl.DateTimeFormat("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone: ZONE,
    }).format(plan[1]?.endsAt ?? 0);
    const [duration, doneAt] = lines[1]?.when ?? [];
    expect(doneAt?.parts[0]?.icon).toEqual({ kind: "line", name: "clock" });
    expect(doneAt?.parts[0]?.text).toMatch(new RegExp(`^(demain\u00A0|\\S+\\.\u00A0)?${end}$`));
    expect(doneAt?.label).toMatch(/^Fin vers /);
    expect(duration?.parts[0]?.icon).toEqual({ kind: "line", name: "time" });
    expect(lines[0]?.when[0].parts[0]?.text).toMatch(/^\d+ (min|h|j)/);
    expect(duration?.label).toMatch(/^Durée\u00A0: \d/);
  });

  it("seul le dernier se retire, et le bouton dit que son prix est rendu", () => {
    const lines = queueLines(queued(), "fr", ZONE);
    expect(lines.map((line) => line.removeLabel)).toEqual([
      null,
      "Retirer Mitochondrie, niveau 5, de la file : son prix vous est rendu.",
    ]);
  });

  it("se lit en anglais", () => {
    const lines = queueLines(queued(), "en", ZONE);
    expect(lines[0]?.what.label).toBe("Vacuole, to level 7");
    expect(lines[1]?.when[1].label).toMatch(/^Done around /);
    expect(lines[0]?.costs[0]?.label).toMatch(/: 1,200$/);
    expect(lines[1]?.removeLabel).toBe(
      "Remove Mitochondrion, level 5, from the queue: its price is given back.",
    );
  });
});
