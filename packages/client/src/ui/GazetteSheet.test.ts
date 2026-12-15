import { DAY_MS, createPlayer, gazette } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { formatCount } from "../game/text";
import { GazetteSheet } from "./GazetteSheet";

const SEASON = 1_800_000_000_000;

describe("la Gazette : les plus puissants", () => {
  it("leurs forces s'écrivent comme partout dans le jeu, l'espace des milliers compris", () => {
    const state = { ...createPlayer(7, SEASON, SEASON + 20 * DAY_MS), tier: 12 };
    const top = gazette(state).top;
    expect(top.some((row) => row.score >= 1000)).toBe(true);
    const html = renderToStaticMarkup(
      createElement(GazetteSheet, { state, lang: "fr", onClose: () => undefined }),
    );
    for (const row of top) expect(html).toContain(`<small>${formatCount(row.score, "fr")}</small>`);
    expect(html).not.toMatch(/<small>\d{4,}<\/small>/);
  });
});
