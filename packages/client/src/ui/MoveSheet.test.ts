import { DAY_MS, MICRO, cellFree, createPlayer, inRichWater, playerCell, zoneAt } from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { weekRichWaters } from "../game/move";
import { MoveMarks } from "./MoveMarks";
import { MoveSheet } from "./MoveSheet";

/**
 * « Se déplacer ici » (R-141, tâche 3) : la fiche d'une case touchée sur la carte, et ce que la
 * carte montre des déplacements. Un refus dit le chemin ; la case reste visible.
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 6 * DAY_MS + 3_600_000;

/** Un joueur du palier 6, riche, que personne ne vient attaquer pendant le test. */
function player(): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 6,
    resources: { sugar: 40_000 * MICRO, bricks: 40_000 * MICRO, proteins: 300 * MICRO },
    shieldUntil: NOW + 20 * DAY_MS,
    nextRaidAt: NOW + 25 * DAY_MS,
  };
}

/** Une case libre de sa zone, dans ou hors des eaux riches. */
function freeCell(state: PlayerState, rich: boolean): OceanCell {
  const home = playerCell(state);
  for (let distance = 6; distance < 120; distance += 3) {
    for (let turn = 0; turn < 360; turn += 10) {
      const angle = (turn * Math.PI) / 180;
      const cell = {
        x: home.x + Math.round(Math.cos(angle) * distance),
        y: home.y + Math.round(Math.sin(angle) * distance),
      };
      const isRich = inRichWater(state.worldSeed, state.seasonStart, cell, state.now);
      if (isRich === rich && cellFree(state, cell, state.now)) return cell;
    }
  }
  throw new Error("aucune case trouvée");
}

const sheet = (state: PlayerState, cell: OceanCell, lang: "fr" | "en" = "fr"): string =>
  renderToStaticMarkup(
    createElement(MoveSheet, {
      state,
      lang,
      cell,
      onClose: () => undefined,
      onOrder: () => true,
      onOpenStore: () => undefined,
    }),
  );

const sendDisabled = (html: string): boolean =>
  /<button[^>]*disabled[^>]*data-testid="move-send"/.test(html);

describe("la fiche « Se déplacer ici »", () => {
  it("une case libre : sa case, le prix, la distance, la durée, l'heure d'arrivée, et le bouton", () => {
    const state = player();
    const cell = freeCell(state, false);
    const html = sheet(state, cell);
    expect(html).toContain("Se déplacer ici");
    expect(html).toMatch(/\d+ cases · /);
    expect(html).toContain("arrivée à");
    expect(html).toContain("attaque vous vise");
    expect(html).toContain("on ne peut pas l’annuler");
    expect(html).not.toContain('data-testid="move-status"');
    expect(html).not.toContain('data-testid="move-rich"');
    expect(sendDisabled(html)).toBe(false);
    expect(sheet(state, cell, "en")).toContain("Move here");
  });

  it("dans des eaux riches, la fiche le dit", () => {
    const state = player();
    const html = sheet(state, freeCell(state, true));
    expect(html).toContain('data-testid="move-rich"');
    expect(html).toContain("Eaux riches");
  });

  it("une case d'une autre zone : le refus dit d'aller par « Remonter »", () => {
    const state = player();
    const home = playerCell(state);
    const other = { x: Math.round(home.x * 0.5), y: Math.round(home.y * 0.5) };
    expect(zoneAt(other.x, other.y)).not.toBe(state.zone);
    const html = sheet(state, other);
    expect(html).toContain("autre zone");
    expect(html).toContain("Remonter");
    expect(sendDisabled(html)).toBe(true);
  });

  it("sans de quoi payer, ou pendant un trajet : le refus le dit, le bouton attend", () => {
    const state = player();
    const cell = freeCell(state, false);
    const poor = { ...state, resources: { sugar: 0, bricks: 0, proteins: 0 } };
    expect(sheet(poor, cell)).toContain("Il vous manque des ressources.");
    expect(sendDisabled(sheet(poor, cell))).toBe(true);
    const moving = {
      ...state,
      move: { ...cell, startsAt: NOW - 60_000, arrivesAt: NOW + 3_600_000 },
    };
    expect(sheet(moving, freeCell(state, true))).toContain("Un trajet est déjà en cours");
  });
});

describe("ce que la carte montre des déplacements", () => {
  const marks = (state: PlayerState, picked: OceanCell | null, named: boolean): string =>
    renderToStaticMarkup(
      createElement(MoveMarks, {
        state,
        camera: { x: picked?.x ?? 0, y: picked?.y ?? 0, span: 30 },
        aspect: 1,
        lang: "fr",
        picked,
        waters: weekRichWaters(state),
        named,
      }),
    );

  it("la case choisie porte une marque", () => {
    const state = player();
    const cell = freeCell(state, false);
    expect(marks(state, cell, true)).toContain('data-testid="move-mark"');
    expect(marks(state, null, true)).not.toContain('data-testid="move-mark"');
  });

  it("pendant un trajet, le bout du chemin dit l'heure d'arrivée", () => {
    const state = player();
    const cell = freeCell(state, false);
    const moving = {
      ...state,
      move: { ...cell, startsAt: NOW - 60_000, arrivesAt: NOW + 3_600_000 },
    };
    const html = marks(moving, cell, true);
    expect(html).toContain('data-testid="move-target"');
    expect(html).toContain("Arrivée à");
  });

  it("de près, les eaux riches portent leur nom ; de loin, non", () => {
    const state = player();
    const water = weekRichWaters(state).find((entry) => entry.zone === state.zone);
    if (water === undefined) throw new Error("eaux riches attendues");
    expect(marks(state, water, true)).toContain("Eaux riches");
    expect(marks(state, water, false)).not.toContain("Eaux riches");
  });
});
