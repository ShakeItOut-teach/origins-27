import { DAY_MS, MICRO, advance, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AllianceSheet } from "./AllianceSheet";

const SEASON = 1_800_000_000_000;
/** Les alliances s'ouvrent au jour 9 : la saison a alors huit jours pleins. */
const NOW = SEASON + 10 * DAY_MS + 3_600_000;

function member(): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return advance(
    {
      ...base,
      tier: 9,
      organelles: { ...base.organelles, nucleus: 6, junctions: 1 },
      resources: { sugar: 100_000 * MICRO, bricks: 100_000 * MICRO, proteins: 100 * MICRO },
      shieldUntil: 0,
      nextRaidAt: NOW + 30 * DAY_MS,
    },
    NOW,
  ).state;
}

describe("la page Entraide de l'alliance", () => {
  it("un seul bouton principal : l'aide à tous est un bouton discret (G-10)", () => {
    const html = renderToStaticMarkup(
      createElement(AllianceSheet, {
        state: member(),
        lang: "fr",
        part: "help",
        onClose: () => undefined,
        onOrder: () => true,
      }),
    );
    expect(html).toMatch(/data-testid="alliance-gift" data-kind="main"/);
    expect(html).toMatch(/data-testid="alliance-help-all" data-kind="quiet"/);
    expect(html.match(/data-kind="main"/g)).toHaveLength(1);
  });
});
