import { DAY_MS, createPlayer } from "@o27/core";
import type { Battle, HumanCard, PlayerState } from "@o27/core";
import { RANKING_IDS } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { legendOf, sideShape } from "../game/facts";
import type { BattleReport } from "../game/reportText";
import { storyOf } from "../game/story";
import type { StoryStep } from "../game/story";
import { FactGlyph } from "./FactView";
import { StoryScene } from "./StoryScene";

/**
 * La fiche d'un combat (ADR 0144) : le camp d'en face se dit par la forme de la carte, un rond pour
 * le monde, un losange pour un autre joueur (G-57) ; plus d'icône au trait du camp (le propriétaire,
 * 21/12/2026 : « Oui, enlève l'icône du camp des Récits aussi », ADR 0152).
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS;

const battle: Battle = {
  mine: "attacker",
  attacker: {
    troops: [{ troop: "hunter", count: 4, each: 20, strong: false, lost: 1 }],
    lines: [],
    total: 80,
    lossPercent: 25,
  },
  defender: {
    troops: [{ troop: "carrier", count: 2, each: 10, strong: false, lost: 2 }],
    lines: [],
    total: 20,
    lossPercent: 100,
  },
  attackerWon: true,
  kind: null,
};

/** Une attaque gagnée contre la place 12 de l'océan. */
const raid: BattleReport = {
  at: NOW - 60_000,
  kind: "raid",
  won: true,
  who: "o:12",
  sugar: 5,
  bricks: 0,
  proteins: 0,
  lost: 0,
  troops: 0,
  battle,
};

/** Un autre humain de la saison, à la place 12 : le rival devient un autre joueur. */
function human(): HumanCard {
  return {
    slot: 12,
    name: "Autre",
    hue: 0,
    tier: 6,
    zone: 0,
    scores: Object.fromEntries(RANKING_IDS.map((id) => [id, 0])) as HumanCard["scores"],
    week: 0,
    contest: 0,
    seenAt: 1,
    family: null,
    banner: null,
    given: 0,
    shield: 0,
  };
}

function scene(step: StoryStep, crowd = false): string {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const state: PlayerState = {
    ...base,
    reports: [raid],
    ...(crowd ? { crowd: { cards: [human()] } } : {}),
  };
  return renderToStaticMarkup(
    createElement(StoryScene, {
      lang: "fr",
      report: raid,
      story: storyOf(state, raid, battle),
      step,
    }),
  );
}

/** Les barres de force et leurs portraits (ADR 0146). */
function duel(html: string): string {
  return html.slice(html.indexOf('data-testid="story-duel"'));
}

describe("le camp d'en face dans la fiche d'un combat (G-57, D-2)", () => {
  it("au portrait des barres de force, la forme du monde, sans icône au trait", () => {
    const row = duel(scene("key"));
    expect(row).toMatch(
      /data-testid="side-mark" data-camp="pve"><i[^>]*data-testid="cut-side-shape" data-side="pve"/,
    );
    expect(row).not.toMatch(/data-icon="(wild|rival|ally)"/);
  });

  it("un autre joueur se dit par le losange de la carte", () => {
    const row = duel(scene("key", true));
    expect(row).toMatch(/data-testid="cut-side-shape" data-side="pvp"/);
    expect(row).not.toMatch(/data-icon="(wild|rival|ally)"/);
  });

  it("à l'approche, le portrait d'en face porte la même forme", () => {
    const html = scene("approach");
    expect(html).toMatch(/data-testid="cut-side-shape" data-side="pve"/);
    expect(html).not.toMatch(/data-icon="(wild|rival|ally)"/);
  });

  it("la légende nomme la forme du camp, dessinée comme sur la carte", () => {
    expect(legendOf("fr", [sideShape("pve"), sideShape("pvp"), sideShape("pve")])).toEqual([
      { id: "side-pve", icon: sideShape("pve"), text: "Le monde" },
      { id: "side-pvp", icon: sideShape("pvp"), text: "Les espèces humaines" },
    ]);
    const glyph = renderToStaticMarkup(createElement(FactGlyph, { icon: sideShape("pvp") }));
    expect(glyph).toContain('data-testid="cut-side-shape" data-side="pvp"');
    expect(glyph).not.toContain("<svg");
  });
});

describe("la feuille de style des Récits", () => {
  /** La feuille telle qu'elle est écrite (le client n'a pas les types de Node). */
  const disk = (
    globalThis as unknown as {
      process: {
        getBuiltinModule: (name: "node:fs") => {
          readFileSync: (path: URL, encoding: "utf8") => string;
        };
      };
    }
  ).process.getBuiltinModule("node:fs");
  const css = disk.readFileSync(new URL("./StoryScene.css", import.meta.url), "utf8");

  it("chaque rembourrage, marge ou écart est un pas de l'échelle, de --space-1 à --space-6", () => {
    const spacings = [
      ...css.matchAll(/^\s*(?:padding|margin|gap|row-gap|column-gap)[a-z-]*:([^;]+);/gm),
    ];
    expect(spacings.length).toBeGreaterThan(0);
    for (const [, value] of spacings) {
      for (const part of (value ?? "").trim().split(/\s+/)) {
        expect(part).toMatch(/^(0|auto|var\(--space-[1-6]\))$/);
      }
    }
  });
});
