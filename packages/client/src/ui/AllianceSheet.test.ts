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
    // La sorte de chaque bouton, lue sur sa balise, quel que soit l'ordre de ses attributs.
    const tag = (id: string): string =>
      /<button[^>]*>/.exec(
        html.slice(html.lastIndexOf("<button", html.indexOf(`data-testid="${id}"`))),
      )?.[0] ?? "";
    expect(tag("alliance-gift")).toContain('data-kind="main"');
    expect(tag("alliance-help-all")).toContain('data-kind="quiet"');
    expect(html.match(/data-kind="main"/g)).toHaveLength(1);
  });
});

describe("la page Politique de l'alliance", () => {
  it("le chef et les bannières arrivent ensemble (G-51)", () => {
    const html = renderToStaticMarkup(
      createElement(AllianceSheet, {
        state: member(),
        lang: "fr",
        part: "politics",
        onClose: () => undefined,
        onOrder: () => true,
      }),
    );
    const chief = html.indexOf('data-testid="politics"');
    expect(chief).toBeGreaterThan(-1);
    expect(html.indexOf('data-testid="banner-list"')).toBeGreaterThan(chief);
    expect(html).not.toContain("on-demand-wait");
  });
});
