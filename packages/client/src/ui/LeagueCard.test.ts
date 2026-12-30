import { DAY_MS, leagueGain, ranking } from "@o27/core";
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

describe("la fiche de la ligue et les lignes du classement (ADR 0250)", () => {
  it("les montants sont ceux que le moteur versera", () => {
    const state = atRank(6);
    const gain = leagueGain(ranking(state, "power"));
    const text = gainsOf(page(state)).replace(/<[^>]*>/g, "");
    expect(text).toBe(
      `>+${formatAmount(gain.sugar, "fr")}+${formatAmount(gain.bricks, "fr")}+${formatAmount(gain.proteins, "fr")}`,
    );
  });

  it.each(["fr", "en"] as const)(
    "aucun coffre de héros, ni dans le gain ni sur une ligne, même au premier (%s, ADR 0262)",
    (lang) => {
      expect(ranking(atRank(1), "power").mine.rank).toBe(1);
      const html = page(atRank(1), lang, true);
      expect(linesOf(html)).toContain('data-rank="5"');
      expect(html).not.toContain('data-icon="chest"');
      expect(html).not.toMatch(/coffres? de héros|hero chests?/i);
    },
  );

  it("le dernier jour, ni gain, ni coffre, ni « ? » : seulement le nom de la ligue", () => {
    const html = page(atRank(1, SEASON_DAYS));
    expect(html).toContain('data-testid="league"');
    expect(html).toContain("Superprédateur");
    expect(html).not.toContain("league-gains");
    expect(html).not.toContain("league-when");
    expect(html).not.toContain("legend-open");
  });

  it.each([
    ["fr", "Dans"],
    ["en", "In"],
  ] as const)(
    "le temps qui reste avant le gain, jamais « minuit » (%s, ADR 0263)",
    (lang, word) => {
      const state = atRank(6);
      const said = (now: number): string | undefined =>
        />([^<]*)<\/span>/.exec(
          page({ ...state, now }, lang).split('data-testid="league-when"')[1] ?? "",
        )?.[1];
      const next = state.seasonStart + 6 * DAY_MS;
      expect(said(next - 3 * 3_600_000 - 20 * 60_000)).toBe(`${word} 3 h 20`);
      expect(said(next - 1)).toBe(`${word} 1 min`);
      expect(page(state, lang)).not.toMatch(/minuit|midnight/i);
    },
  );

  it("le « ? » dit d'où vient le gain, et son ouverture est comptée (C-17)", () => {
    expect(page(atRank(6))).not.toContain("heures de production");
    expect(page(atRank(6), "fr", true)).toContain("2 heures de production de la cellule");
    expect(held.gestures).toContain("legendLeague");
  });
});
