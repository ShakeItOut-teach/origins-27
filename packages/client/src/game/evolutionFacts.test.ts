import { MICRO, createPlayer, BOOST_MS } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { EVOLUTION_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { evolutionLegend, runningFact } from "./evolutionFacts";
import { evolutionPriceIcons } from "./priceIcons";
import { translate } from "./text";

const NOW = Date.UTC(2026, 11, 7, 9, 0);
const FIRST = EVOLUTION_IDS[0];

function player(more: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, NOW - 86_400_000, NOW);
  return {
    ...base,
    tier: 12,
    organelles: { ...base.organelles, nucleus: 6, plasmid: 3 },
    resources: { sugar: 90_000 * MICRO, bricks: 90_000 * MICRO, proteins: 900 * MICRO },
    ...more,
  };
}

const ids = (state: PlayerState, chosen: (typeof EVOLUTION_IDS)[number] | null): string[] =>
  evolutionLegend(state, "fr", chosen).map((entry) => entry.id);

/** La légende du « ? » des évolutions (G-60) : chaque icône montrée, une fois, et aucune autre. */
describe("la légende des évolutions", () => {
  it("sans rien qui s'exprime ni rien de touché : rien à nommer", () => {
    expect(ids(player(), null)).toEqual([]);
    expect(runningFact(player(), "fr")).toBeNull();
  });

  it("une évolution qui s'exprime : le chronomètre, et l'accélérateur seulement s'il y en a", () => {
    const research = { evolution: FIRST, toLevel: 1, endsAt: NOW + 3_600_000 };
    const without = ids(player({ research, boostMs: 0 }), null);
    expect(without).toContain("time");
    expect(without).not.toContain("boost");
    const withBoost = ids(player({ research, boostMs: 2 * BOOST_MS }), null);
    expect(withBoost).toContain("boost");
    expect(new Set(withBoost).size).toBe(withBoost.length);
  });

  it("une évolution touchée : son niveau, son prix quand la fiche le montre, chacun une fois", () => {
    const state = player();
    const shown = ids(state, FIRST);
    expect(shown).toContain("level");
    for (const icon of evolutionPriceIcons(state, "fr", FIRST)) {
      expect(shown).toContain(icon.kind === "line" ? icon.name : icon.kind);
    }
    expect(shown).not.toContain("boost");
    expect(new Set(shown).size).toBe(shown.length);
  });

  it("le cadenas est nommé quand une case est fermée, et seulement alors", () => {
    const lock = evolutionLegend(player(), "fr", FIRST).find((entry) => entry.id === "lock");
    expect(lock?.text).toBe(translate("fr", "legend.closed"));
    const base = player();
    const evolutions = { ...base.evolutions };
    for (const id of EVOLUTION_IDS) evolutions[id] = 3;
    const open = player({ evolutions, organelles: { ...base.organelles, plasmid: 5 } });
    expect(ids(open, FIRST)).not.toContain("lock");
  });

  it("Fourrage : la légende dit la récolte dans l'océan", () => {
    const words = evolutionLegend(player(), "fr", "foraging").map((entry) => entry.text);
    expect(words).toContain("Récolte dans l’océan");
    expect(words).not.toContain("Récolte rentrée");
  });
});
