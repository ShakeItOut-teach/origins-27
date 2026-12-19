import { DAY_MS, applyOrder, createPlayer, isAlly, nearRivals } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RelationLegend, RelationMark } from "./RelationMark";
import { RivalsView } from "./RivalsView";

/**
 * La liste des rivaux, demande du propriétaire du 15/12/2026 (ADR 0121) : « enlève le chiffre
 * romain. Fais commencer le nom plus proche de la cellule, on y met aussi l'icone de l'enemi
 * plutot que sa couleur de cellule. mets le bouclier à la place de garde et laisse le reste ».
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 12 * DAY_MS;

/** Un joueur entré dans l'alliance de son plus proche voisin, ses Jonctions bâties (ADR 0104). */
function allied(): PlayerState {
  const start = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const base: PlayerState = {
    ...start,
    tier: 9,
    organelles: { ...start.organelles, junctions: 1 },
  };
  const banner = nearRivals(base).find((rival) => rival.banner !== null)?.banner;
  if (banner === undefined || banner === null) throw new Error("un voisin à bannière attendu");
  const joined = applyOrder(base, { type: "joinAlliance", banner }, NOW);
  if (!joined.ok) throw new Error(`entrée refusée : ${joined.error}`);
  return joined.state;
}

/** Le contenu de chaque bouton de rival, dans l'ordre de l'écran, retrouvé par son repère de test. */
function rows(state: PlayerState): string[] {
  const html = renderToStaticMarkup(
    createElement(RivalsView, { state, lang: "fr", onOrder: () => false }),
  );
  return [...html.matchAll(/<button[^>]*data-testid="rival-[^"]+"[^>]*>([\s\S]*?)<\/button>/g)].map(
    (match) => match[1] ?? "",
  );
}

describe("la liste des rivaux (ADR 0121)", () => {
  it("n'écrit plus de chiffre romain devant le nom", () => {
    const list = rows(allied());
    expect(list.length).toBeGreaterThan(2);
    for (const row of list) {
      expect(row).not.toMatch(/>\s*(I|II|III|IV|V|VI|VII|VIII|IX|X)\s*</);
    }
  });

  it("montre le bouclier gravé à la place du mot, que le lecteur d'écran entend encore", () => {
    for (const row of rows(allied())) {
      const guard = /data-testid="rival-guard">([\s\S]*?)<\/strong><\/span>/.exec(row)?.[1] ?? "";
      expect(guard).toContain('data-glyph="rubric-defense"');
      expect(guard).toMatch(/>(Garde|Défense)</);
      expect(guard).toMatch(/<strong>\d[^<]*$/);
    }
  });

  it("marque l'allié de la bannière de l'Alliance, pas d'une pastille de couleur", () => {
    const state = allied();
    const list = rows(state);
    expect(nearRivals(state).some((rival) => isAlly(state, rival))).toBe(true);
    nearRivals(state).forEach((rival, index) => {
      const row = list[index] ?? "";
      expect(row.includes('data-glyph="rubric-alliance"')).toBe(isAlly(state, rival));
    });
  });
});

describe("la marque d'un allié ou d'un ennemi (ADR 0121)", () => {
  const mark = (relation: "ally" | "neutral" | "enemy"): string =>
    renderToStaticMarkup(createElement(RelationMark, { relation, lang: "fr" }));

  it("l'ennemi porte la mire des rivaux, l'allié la bannière, le neutre rien", () => {
    expect(mark("enemy")).toContain('data-glyph="rubric-rivals"');
    expect(mark("enemy")).toMatch(/role="img" aria-label="ennemi"/);
    expect(mark("ally")).toContain('data-glyph="rubric-alliance"');
    expect(mark("ally")).toMatch(/role="img" aria-label="allié"/);
    expect(mark("neutral")).toBe("");
  });

  it("la légende ne montre que les deux marques qui existent", () => {
    const legend = renderToStaticMarkup(createElement(RelationLegend, { lang: "fr" }));
    expect(legend).toContain('data-glyph="rubric-alliance"');
    expect(legend).toContain('data-glyph="rubric-rivals"');
    expect(legend).not.toMatch(/[Nn]eutre/);
  });
});
