import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, DRILL_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DrillPanel } from "../ui/DrillPanel";
import { drillFact, drillLegend } from "./drillFacts";
import { factIcons, legendOf, line } from "./facts";
import { rankPriceIcons } from "./priceIcons";

/**
 * Les pouvoirs militaires en icônes et en chiffres (G-60) : l'icône de ce que le pouvoir change,
 * son chiffre, puis le double chevron et le chiffre du niveau suivant ; la phrase à voix haute.
 */
const NOW = Date.UTC(2026, 11, 7, 9, 0);

function player(drills: Partial<PlayerState["drills"]> = {}): PlayerState {
  const base = createPlayer(7, NOW - 86_400_000, NOW);
  return {
    ...base,
    tier: 12,
    organelles: { ...base.organelles, nucleus: 6, reticulum: 4, nursery: 4 },
    resources: { sugar: 90_000 * MICRO, bricks: 90_000 * MICRO, proteins: 900 * MICRO },
    drills: { fury: 0, guard: 0, survival: 0, haste: 0, ...drills },
  };
}

describe("un pouvoir militaire en icônes (G-60)", () => {
  it("chaque pouvoir a son icône, une seule par sens", () => {
    const icons = DRILL_IDS.map((id) => drillFact(player(), "fr", id).parts[0]?.icon);
    expect(icons).toEqual([
      { kind: "line", name: "attack" },
      { kind: "line", name: "defense" },
      { kind: "line", name: "fallen" },
      { kind: "line", name: "time" },
    ]);
  });

  it("ce qu'il donne, puis le niveau suivant derrière le double chevron ; la phrase à voix haute", () => {
    const fact = drillFact(player({ fury: 2 }), "fr", "fury");
    expect(fact.label).toMatch(/^Attaque\s:\s\+4\s%\s→\s\+6\s%$/u);
    expect(fact.parts.map((part) => part.text?.replace(/\s/gu, " "))).toEqual(["+4 %", "+6 %"]);
    expect(fact.parts[1]?.icon).toEqual({ kind: "line", name: "levelUp" });
  });

  it("au plus haut niveau, un seul chiffre", () => {
    const top = player({ fury: BALANCE.drills.maxLevel });
    expect(drillFact(top, "fr", "fury").parts).toHaveLength(1);
  });

  it("la légende : l'icône du pouvoir, le chevron s'il y a un niveau suivant, le prix", () => {
    const ids = drillLegend(player({ fury: 2 }), "fr", "fury").map((entry) => entry.id);
    expect(ids).toContain("attack");
    expect(ids).toContain("levelUp");
    expect(new Set(ids).size).toBe(ids.length);
    expect(drillLegend(player(), "fr", "guard").map((entry) => entry.id)).not.toContain("levelUp");
  });

  it("le prix n'est nommé que montré ; le chronomètre du rang suivant, plus bas, l'est aussi", () => {
    const base = player({ fury: 2 });
    const rank = rankPriceIcons(base);
    expect(rank.at(-1)).toEqual(line("time"));
    const ids = drillLegend(base, "fr", "fury").map((entry) => entry.id);
    expect(ids).toEqual(expect.arrayContaining(["sugar", "bricks", "proteins", "time"]));
    // Sans Réticulum, la fiche du pouvoir cache son prix : la légende ne le nomme pas.
    const bare = { ...base, organelles: { ...base.organelles, reticulum: 0 } };
    const shown = legendOf("fr", [
      ...factIcons([drillFact(bare, "fr", "fury")]),
      ...rankPriceIcons(bare),
    ]);
    expect(drillLegend(bare, "fr", "fury")).toEqual(shown);
  });

  it("l'écran : l'effet sans phrase, un « ? » fermé", () => {
    const html = renderToStaticMarkup(
      createElement(DrillPanel, {
        state: player({ fury: 2 }),
        lang: "fr",
        onOrder: () => undefined,
        onOpenStore: () => undefined,
      }),
    );
    expect(html).toMatch(
      /data-testid="drill-effect"><span class="fact" role="img" aria-label="Attaque/,
    );
    expect(html).toContain('data-testid="drills-legend"');
  });
});
