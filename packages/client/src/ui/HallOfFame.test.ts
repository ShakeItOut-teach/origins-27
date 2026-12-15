// Le Hall of Fame à la Gazette (ADR 0111, 25A et 26B ; spécification du tournoi, partie 11) :
// chaque monde des saisons passées, la dernière saison en tête, tel que la foule l'apporte.
import { createPlayer, hallOfFame } from "@o27/core";
import type { HallOfFameLine } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GazetteSheet } from "./GazetteSheet";
import { HallOfFame } from "./HallOfFame";

const words = (html: string): string => html.replace(/<[^>]*>/g, " ").replace(/ +/g, " ");

const apex = (name: string, points: number, rank: number) =>
  ({ name, lineage: "tyrannosaur", banner: "aby", points, won: rank === 1 ? 4 : 2, rank }) as const;

const LINES: readonly HallOfFameLine[] = [
  {
    seasonStart: Date.UTC(2027, 1, 1),
    world: 1,
    winner: {
      banner: "aby",
      points: 214,
      apexes: 9,
      members: [apex("Velum gigas", 61, 1), apex("Lepto viridis", 40, 3)],
    },
    champion: apex("Velum gigas", 61, 1),
  },
  { seasonStart: Date.UTC(2027, 0, 4), world: 2, winner: null, champion: null },
];

describe("la rubrique Hall of Fame de la Gazette", () => {
  it("chaque monde, dans l'ordre reçu : l'alliance gagnante, ses APEX, le meilleur APEX", () => {
    const html = renderToStaticMarkup(createElement(HallOfFame, { lang: "fr", lines: LINES }));
    const text = words(html);
    expect(text).toContain("Hall of Fame");
    expect(text).toContain("Saison du 1 février 2027 · monde 1");
    expect(text).toContain("Alliance gagnante Les Abyssaux 214 points · 9 APEX");
    expect(text).toContain("Lepto viridis Tyrannosaure · 40 points");
    expect(text).toContain("Meilleur APEX Velum gigas Tyrannosaure · 61 points Les Abyssaux");
    // Le meilleur APEX du monde 1 en grand ; chaque APEX de l'alliance en unité (ADR 0116).
    expect(html.match(/class="apex-engraving"/g)).toHaveLength(1);
    expect(html.match(/apex-unit is-24/g)).toHaveLength(2);
    expect(text.indexOf("monde 1")).toBeLessThan(text.indexOf("monde 2"));
    expect(text).toContain("Aucune alliance n’a gagné le monde 2 cette saison.");
  });

  it("aucune saison finie : la rubrique n'existe pas (règle F-03)", () => {
    expect(renderToStaticMarkup(createElement(HallOfFame, { lang: "fr", lines: [] }))).toBe("");
  });

  it("la Gazette la montre quand la foule l'apporte", () => {
    const base = { ...createPlayer(7, 0, 1000), tier: 12 };
    const gazette = (state: typeof base) =>
      renderToStaticMarkup(
        createElement(GazetteSheet, { state, lang: "en", onClose: () => undefined }),
      );
    expect(hallOfFame(base)).toEqual([]);
    expect(gazette(base)).not.toContain('data-testid="gazette-fame"');
    const html = gazette({ ...base, crowd: { cards: base.crowd?.cards ?? [], hallOfFame: LINES } });
    expect(html).toContain('data-testid="gazette-fame"');
    expect(words(html)).toContain("Season of 1 February 2027 · world 1");
  });
});
