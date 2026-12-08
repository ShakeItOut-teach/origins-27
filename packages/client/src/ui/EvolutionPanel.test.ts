import { DAY_MS, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, EVOLUTION_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Lang } from "../game/text";
import { EvolutionPanel } from "./EvolutionPanel";

/**
 * L'arbre des évolutions sans tirage de saison (RJ-03, maquette « après » de RJ-02) : les
 * douze médaillons disent leur niveau, aucun ne porte de pastille « favorisée », aucun n'est
 * « dormant », et la phrase qui annonçait le tirage a disparu, en français comme en anglais.
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 12 * DAY_MS;

/** Un joueur du palier 8, Noyau au niveau 3, dans le monde donné. */
function player(worldSeed: number): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed, slot: 4 });
  return { ...base, tier: 8, organelles: { ...base.organelles, nucleus: 3 } };
}

const panel = (state: PlayerState, lang: Lang): string =>
  renderToStaticMarkup(
    createElement(EvolutionPanel, {
      state,
      lang,
      onOrder: () => undefined,
      onOpenStore: () => undefined,
    }),
  );

/** Le dessin de chaque médaillon d'évolution, dans l'ordre de la page. */
function medallions(html: string): string[] {
  return EVOLUTION_IDS.map((id) => {
    const start = html.indexOf(`data-testid="evolution-${id}"`);
    expect(start).toBeGreaterThan(-1);
    return html.slice(start, html.indexOf("</svg>", start));
  });
}

/** Les mots du tirage de saison, tels que le jeu les écrivait avant RJ-03. */
const DRAW_WORDS: Readonly<Record<Lang, RegExp>> = {
  fr: /dorman|dort |favoris/i,
  en: /dormant|favoured/i,
};

describe("l'arbre des évolutions, sans tirage de saison (RJ-03)", () => {
  for (const lang of ["fr", "en"] as const) {
    it(`${lang} : ni phrase du tirage, ni pastille, ni dormante, dans tous les mondes`, () => {
      for (const worldSeed of [0, 1, 7, 27, 40]) {
        const html = panel(player(worldSeed), lang);
        expect(html).not.toMatch(DRAW_WORDS[lang]);
        for (const medallion of medallions(html)) {
          // Un seul cercle : le disque. Plus de pastille de gomme-gutte à côté.
          expect(medallion.match(/<circle/g)).toHaveLength(1);
        }
      }
    });
  }

  it("chacune des douze dit son niveau sur son étiquette", () => {
    const html = panel(player(27), "fr");
    const max = String(BALANCE.research.maxLevel);
    for (const id of EVOLUTION_IDS) {
      const start = html.indexOf(`data-testid="evolution-${id}"`);
      const end = html.indexOf("</button>", start);
      expect(html.slice(start, end)).toContain(`>0/${max}</span>`);
    }
  });
});
