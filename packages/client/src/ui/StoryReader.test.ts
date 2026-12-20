import { DAY_MS, createPlayer } from "@o27/core";
import type { Battle, PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { BattleReport } from "../game/reportText";
import { StoryReader } from "./StoryReader";

/** Le lecteur d'un récit (ADR 0144), vu à l'écran : quatre barres, une image, le détail replié. */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS;
const noop = (): void => undefined;

const battle: Battle = {
  mine: "defender",
  attacker: {
    troops: [{ troop: "hunter", count: 4, each: 12, strong: false, lost: 2 }],
    lines: [],
    total: 48,
    lossPercent: 30,
  },
  defender: {
    troops: [{ troop: "carrier", count: 3, each: 10, strong: false, lost: 1 }],
    lines: [{ key: "wall", value: 24, percent: 0 }],
    total: 54,
    lossPercent: 20,
  },
  attackerWon: false,
  kind: null,
  foeAt: { x: 12, y: -40 },
};

const report: BattleReport = {
  at: NOW - 60_000,
  kind: "defense",
  won: true,
  who: "o:12",
  sugar: 0,
  bricks: 0,
  proteins: 0,
  lost: 0,
  troops: 1,
  battle,
};

function render(): string {
  const state: PlayerState = {
    ...createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 }),
    reports: [report],
  };
  return renderToStaticMarkup(
    createElement(StoryReader, { state, lang: "fr", report, onClose: noop }),
  );
}

describe("le lecteur d'un récit", () => {
  it("une barre par image, la première en cours, et la planche I", () => {
    const html = render();
    const bars = /<ol class="story-bars"[^>]*>(.*?)<\/ol>/.exec(html)?.[1] ?? "";
    expect(bars.match(/<li/g)).toHaveLength(4);
    expect(html).toContain('class="is-now"');
    expect(html).toContain("Pl. I");
    expect(html).toContain("L’approche");
  });

  it("au début, on ne peut qu'avancer ; les flèches se voient et se nomment", () => {
    const html = render();
    expect(html).toContain('data-testid="story-next"');
    expect(html).toContain('aria-label="Image suivante"');
    expect(html).not.toContain('data-testid="story-previous"');
  });

  it("la défense se raconte avec sa planche, sa légende et le détail chiffré replié", () => {
    const html = render();
    expect(html).toContain('data-testid="story-legend"');
    expect(html).toContain("vers votre cellule.");
    expect(html).toContain("Attaquant en 12 E · 40 N");
    expect(html).toContain("<details");
    expect(html).not.toContain("<details open");
    expect(html).toContain("Le détail chiffré");
    expect(html).toContain('data-testid="battle-attacker"');
    expect(html).toContain('data-testid="battle-defender"');
  });

  it("l'image est muette pour un lecteur d'écran : la légende dit tout", () => {
    expect(render()).toMatch(/class="story-scene is-approach is-defending" aria-hidden="true"/);
  });
});
