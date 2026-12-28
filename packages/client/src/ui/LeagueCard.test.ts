import { leagueGain, ranking } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { SEASON_DAYS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { atRank } from "../game/leagueRank.fixture";
import { formatAmount } from "../game/text";
import type { Lang } from "../game/text";
import { RankingSheet } from "./RankingSheet";

const held = { open: false, gestures: [] as string[] };

vi.mock("../game/useLegend", () => ({
  useLegend: (gesture: string) => {
    held.gestures.push(gesture);
    return {
      open: held.open,
      toggle: () => undefined,
      id: "legende",
      button: { current: null },
      panel: { current: null },
    };
  },
}));

function page(state: PlayerState, lang: Lang = "fr", open = false): string {
  held.open = open;
  return renderToStaticMarkup(
    createElement(RankingSheet, { state, lang, onClose: () => undefined }),
  );
}

const gainsOf = (html: string): string =>
  html.split('data-testid="league-gains"')[1]?.split("</ul>")[0] ?? "";
const linesOf = (html: string): string => html.split('data-testid="ranking-list"')[1] ?? "";
const chestsOf = (html: string): number[] =>
  [...linesOf(html).matchAll(/aria-label="\+(\d) coffres? de héros à minuit"/g)].map(([, n]) =>
    Number(n),
  );

describe("la fiche de la ligue et les lignes du classement (ADR 0250)", () => {
  it("les montants sont ceux que le moteur versera", () => {
    const state = atRank(6);
    const gain = leagueGain(ranking(state, "power"));
    const text = gainsOf(page(state)).replace(/<[^>]*>/g, "");
    expect(text).toBe(
      `>+${formatAmount(gain.sugar, "fr")}+${formatAmount(gain.bricks, "fr")}+${formatAmount(gain.proteins, "fr")}`,
    );
  });

  it.each([
    [1, "+5 coffres de héros"],
    [5, "+1 coffre de héros"],
  ])("au rang %i, le gain dit aussi « %s »", (rank, label) => {
    expect(ranking(atRank(rank), "power").mine.rank).toBe(rank);
    expect(gainsOf(page(atRank(rank)))).toContain(`aria-label="${label}"`);
  });

  it("au rang 6, le gain n'a pas de coffre, mais les cinq premières lignes gardent les leurs", () => {
    const html = page(atRank(6));
    expect(gainsOf(html)).not.toContain('data-icon="chest"');
    expect(chestsOf(html)).toEqual([5, 4, 3, 2, 1]);
  });

  it("un Spécimen parmi les premiers porte les coffres que gagnerait qui le dépasse", () => {
    const html = page(atRank(1));
    expect(chestsOf(html)).toEqual([5, 4, 3, 2, 1]);
    expect(linesOf(html)).toMatch(/Spécimen[^<]*<\/span>.*?\+4 coffres de héros à minuit/);
    expect(linesOf(page(atRank(1), "en"))).toContain('aria-label="+1 hero chest at midnight"');
  });

  it("le dernier jour, ni gain, ni coffre, ni « ? » : seulement le nom de la ligue", () => {
    const html = page(atRank(1, SEASON_DAYS));
    expect(html).toContain('data-testid="league"');
    expect(html).toContain("Superprédateur");
    expect(html).not.toContain("league-gains");
    expect(html).not.toContain("À minuit");
    expect(html).not.toContain("legend-open");
    expect(chestsOf(html)).toEqual([]);
  });

  it("le « ? » dit d'où vient le gain, et son ouverture est comptée (C-17)", () => {
    expect(page(atRank(6))).not.toContain("heures de production");
    expect(page(atRank(6), "fr", true)).toContain("2 heures de production de la cellule");
    expect(held.gestures).toContain("legendLeague");
  });
});
