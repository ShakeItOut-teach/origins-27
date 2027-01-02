import { MICRO, createPlayer, modifierPercent } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, DRILL_IDS } from "@o27/data";
import type { DrillId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DrillDetail } from "../ui/DrillDetail";
import { DrillPanel } from "../ui/DrillPanel";
import { drillFact, drillLegend, drillPriceShown } from "./drillFacts";
import { factIcons, legendOf, line } from "./facts";
import { rankIcons } from "./priceIcons";
import { STAT_ICONS } from "./statFacts";
import { translate } from "./text";

/**
 * Les pouvoirs militaires en icônes et en chiffres (G-60) : les icônes de ce que le pouvoir change,
 * les mêmes que pour une évolution (G-04), son chiffre, puis le chevron « ensuite » et le chiffre
 * du niveau suivant ; la phrase à voix haute.
 */
const NOW = Date.UTC(2026, 11, 7, 9, 0);

function player(drills: Partial<PlayerState["drills"]> = {}): PlayerState {
  const base = createPlayer(7, NOW - 86_400_000, NOW);
  return {
    ...base,
    boostMs: 0,
    startBoostMs: 0,
    tier: 12,
    organelles: { ...base.organelles, nucleus: 6, reticulum: 4, nursery: 4 },
    resources: { sugar: 90_000 * MICRO, bricks: 90_000 * MICRO, proteins: 900 * MICRO },
    drills: { fury: 0, guard: 0, survival: 0, haste: 0, ...drills },
  };
}

function hardened(survival: number, led = false): PlayerState {
  const base = player({ survival });
  const hero = { level: 1, stars: 0, experience: 0 };
  const team = {
    ...base.heroes,
    owned: { "heros-mosasaure": { ...hero, stars: 4 }, "heros-coelacanthe": hero },
    offense: "heros-mosasaure",
    defense: "heros-coelacanthe",
  } as const;
  return {
    ...base,
    organelles: { ...base.organelles, nucleus: 20 },
    mutations: ["swiftCilia", "quickDivision", "flagellum"],
    heroes: led ? team : base.heroes,
  };
}

function drillSheet(state: PlayerState, id: DrillId): string {
  return renderToStaticMarkup(
    createElement(DrillDetail, {
      state,
      lang: "fr",
      id,
      onOrder: () => undefined,
      onOpenStore: () => undefined,
    }),
  );
}

describe("un pouvoir militaire en icônes (G-60)", () => {
  it("chaque pouvoir a les icônes de son effet, celles d'une évolution au même effet (G-04)", () => {
    for (const id of DRILL_IDS) {
      const stat = BALANCE.drills.powers[id].stat;
      const icons = drillFact(player(), "fr", id)
        .parts.filter((part) => part.text === undefined)
        .map((part) => part.icon);
      expect(icons).toEqual(STAT_ICONS[stat].map((name) => line(name)));
    }
    // La durée des naissances : les cellules, puis le chronomètre, comme partout.
    const haste = drillFact(player(), "fr", "haste").parts.map((part) => part.icon);
    expect(haste.slice(0, 2)).toEqual([line("cells"), line("time")]);
  });

  it("ce qu'il donne, puis le niveau suivant derrière le chevron « ensuite » ; la phrase à voix haute", () => {
    const fact = drillFact(player({ fury: 2 }), "fr", "fury");
    expect(fact.label).toMatch(/^Attaque\s:\s\+4\s%\s→\s\+6\s%$/u);
    const numbers = fact.parts.filter((part) => part.text !== undefined);
    expect(numbers.map((part) => part.text?.replace(/\s/gu, " "))).toEqual(["+4 %", "+6 %"]);
    expect(numbers[1]?.icon).toEqual(line("then"));
  });

  it("au plus haut niveau, un seul chiffre", () => {
    const top = player({ fury: BALANCE.drills.maxLevel });
    const parts = drillFact(top, "fr", "fury").parts;
    expect(parts.filter((part) => part.text !== undefined)).toHaveLength(1);
    expect(parts.map((part) => part.icon)).not.toContainEqual(line("then"));
  });

  it("au plancher des pertes, la fiche de la Survie le dit et ne promet plus de niveau suivant", () => {
    const FLOOR_NOTE = `data-testid="drill-floor">${translate("fr", "tree.state.floor")}`;
    const cases = [
      [hardened(2), /^Pertes au combat\s:\s−10\s%\s→\s−15\s%$/u, false],
      [hardened(3), /^Pertes au combat\s:\s−15\s%\s→\s−20\s%$/u, false],
      [hardened(7), /^Pertes au combat\s:\s−35\s%\s→\s−40\s%$/u, false],
      [hardened(6, true), /^Pertes au combat\s:\s−30\s%\s→\s−35\s%$/u, false],
      [hardened(7, true), /^Pertes au combat\s:\s−35\s%$/u, true],
      [hardened(BALANCE.drills.maxLevel), /^Pertes au combat\s:\s−40\s%$/u, false],
    ] as const;
    for (const [state, label, floor] of cases) {
      const fact = drillFact(state, "fr", "survival");
      expect(fact.label).toMatch(label);
      const html = drillSheet(state, "survival");
      expect(html).toContain(`aria-label="${fact.label}"`);
      expect(html.includes(FLOOR_NOTE)).toBe(floor);
    }
    const still = hardened(7, true);
    const rich = { ...still, resources: { ...still.resources, proteins: 9_000 * MICRO } };
    expect(drillSheet(rich, "survival")).toMatch(
      /<button type="button" class="button button-small" data-testid="drill-buy-survival">/,
    );
  });

  it("la Survie fait encore gagner tant que le total n'est pas au plancher, héros compris", () => {
    for (const led of [false, true]) {
      for (let survival = 0; survival < BALANCE.drills.maxLevel; survival++) {
        const now = modifierPercent(hardened(survival, led), "losses");
        const next = modifierPercent(hardened(survival + 1, led), "losses");
        const still = drillSheet(hardened(survival, led), "survival").includes("drill-floor");
        expect(next < now, `Survie ${String(survival)}, héros ${String(led)}`).toBe(!still);
      }
    }
  });

  it("au plancher sans aucun niveau d'un pouvoir, la fiche dit ce que vaut le premier et le plancher", () => {
    const base = hardened(0);
    const frenzy = BALANCE.research.maxLevel;
    const state = { ...base, evolutions: { ...base.evolutions, frenzy } };
    expect(modifierPercent(state, "trainTime")).toBe(BALANCE.modifierFloorPercent);
    expect(drillFact(state, "fr", "haste").label).toMatch(/\s:\s−4\s%$/u);
    expect(drillSheet(state, "haste")).toContain('data-testid="drill-floor"');
  });

  it("la légende : l'icône du pouvoir, le chevron s'il y a un niveau suivant, le prix", () => {
    const ids = drillLegend(player({ fury: 2 }), "fr", "fury").map((entry) => entry.id);
    expect(ids).toContain("attack");
    expect(ids).toContain("then");
    expect(new Set(ids).size).toBe(ids.length);
    expect(drillLegend(player(), "fr", "guard").map((entry) => entry.id)).not.toContain("then");
  });

  it("le prix n'est nommé que montré ; le chronomètre du rang suivant, plus bas, l'est aussi", () => {
    const base = player({ fury: 2 });
    const rank = rankIcons(base);
    expect(rank.at(-1)).toEqual(line("time"));
    const ids = drillLegend(base, "fr", "fury").map((entry) => entry.id);
    expect(ids).toEqual(expect.arrayContaining(["sugar", "bricks", "proteins", "time"]));
  });

  it("sans Réticulum, la fiche cache le prix du pouvoir : la légende ne le nomme pas", () => {
    // Un rang en cours : le prix du rang suivant n'est pas montré non plus, rien ne nomme le sucre.
    const busy = { ...player({ fury: 2 }), rankResearch: { rank: 2, endsAt: NOW + 60_000 } };
    expect(rankIcons(busy)).toEqual([]);
    expect(drillPriceShown(busy, "fury")).toBe(true);
    const priced = drillLegend(busy, "fr", "fury").map((entry) => entry.id);
    expect(priced).toEqual(expect.arrayContaining(["sugar", "bricks", "proteins"]));
    const bare = { ...busy, organelles: { ...busy.organelles, reticulum: 0 } };
    expect(drillPriceShown(bare, "fury")).toBe(false);
    const ids = drillLegend(bare, "fr", "fury").map((entry) => entry.id);
    expect(ids).not.toContain("sugar");
    expect(ids).not.toContain("bricks");
    expect(drillLegend(bare, "fr", "fury")).toEqual(
      legendOf("fr", factIcons([drillFact(bare, "fr", "fury")])),
    );
  });

  it("l'écran : l'effet sans phrase, un « ? » fermé", () => {
    const html = renderToStaticMarkup(
      createElement(DrillPanel, {
        ...{ state: player({ fury: 2 }), lang: "fr", title: "Cellules filles" },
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
