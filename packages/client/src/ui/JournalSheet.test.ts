import { DAY_MS, createPlayer } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { JournalSheet } from "./JournalSheet";

/** Le confort des rapports (lot 2, ADR 0082), vu à l'écran. */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS;
const noop = (): void => undefined;

function report(kind: Report["kind"], extra: Partial<Report> = {}): Report {
  return {
    at: NOW - 60_000,
    kind,
    won: true,
    who: "",
    sugar: 0,
    bricks: 0,
    proteins: 0,
    lost: 0,
    troops: 0,
    ...extra,
  };
}

function render(reports: readonly Report[]): string {
  const state: PlayerState = { ...createPlayer(7, SEASON, NOW), reports };
  return renderToStaticMarkup(
    createElement(JournalSheet, {
      state,
      lang: "fr",
      onClose: noop,
      onOpenBattle: noop,
    }),
  );
}

describe("le journal", () => {
  it("un rapport par ligne, avec son titre", () => {
    const html = render([report("raid", { who: "o:99999", won: true })]);
    expect(html.match(/data-testid="journal-row"/g)).toHaveLength(1);
  });
});

describe("les rapports, lot 2 du confort de jeu", () => {
  it("les récoltes à la suite tiennent sur une ligne qui fait les comptes (QV-04)", () => {
    const html = render([
      report("harvest", { sugar: 2_000_000 }),
      report("harvest", { sugar: 3_000_000 }),
      report("harvest", { sugar: 1_000_000 }),
    ]);
    expect(html).toContain("3 récoltes rentrées");
    expect(html.match(/data-testid="journal-group"/g)).toHaveLength(1);
    expect(html).not.toContain('data-testid="journal-row"');
  });

  it("le nom du rival se touche pour ne voir que ses rapports (QV-05)", () => {
    const html = render([report("raid", { who: "o:99999", won: true })]);
    expect(html).toContain('data-testid="journal-foe"');
  });
});
