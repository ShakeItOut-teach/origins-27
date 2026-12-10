import { DAY_MS, applyOrder, createPlayer, isAlly, nearRivals } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MARK_SELECTORS } from "../game/tutorialMarks";
import { RivalsView } from "./RivalsView";

/**
 * Demande du propriétaire du 10/12/2026 : le tuto « Attaquer un rival » le menait vers son plus
 * proche voisin, devenu son allié, qu'on ne peut pas attaquer. « Il faut éviter de proposer cela
 * dans ce cas. »
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 12 * DAY_MS;

/** Un joueur entré dans l'alliance de son plus proche voisin. */
function allied(): PlayerState {
  const base: PlayerState = {
    ...createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 }),
    tier: 9,
  };
  const banner = nearRivals(base).find((rival) => rival.banner !== null)?.banner;
  if (banner === undefined || banner === null) throw new Error("un voisin à bannière attendu");
  const joined = applyOrder(base, { type: "joinAlliance", banner }, NOW);
  if (!joined.ok) throw new Error(`entrée refusée : ${joined.error}`);
  return joined.state;
}

/** Les rivaux de la liste, avec leur classe, dans l'ordre de l'écran. */
function buttons(html: string): { id: string; classes: string[] }[] {
  return [
    ...html.matchAll(/<button type="button" class="([^"]*)" data-testid="rival-([^"]+)"/g),
  ].map((match) => ({ id: match[2] ?? "", classes: (match[1] ?? "").split(" ") }));
}

describe("les rivaux montrés par les tutos", () => {
  it("un allié est marqué dans la liste, et le tuto ne le vise jamais", () => {
    const state = allied();
    const html = renderToStaticMarkup(
      createElement(RivalsView, { state, lang: "fr", onOrder: () => false }),
    );
    const list = buttons(html);
    const rivals = nearRivals(state);
    expect(list.map((button) => button.id)).toEqual(rivals.map((rival) => rival.id));
    expect(rivals.some((rival) => isAlly(state, rival))).toBe(true);
    expect(rivals.some((rival) => !isAlly(state, rival))).toBe(true);
    for (const rival of rivals) {
      const classes = list.find((button) => button.id === rival.id)?.classes ?? [];
      expect(classes.includes("is-ally")).toBe(isAlly(state, rival));
    }
    // Le repère des tutos « Attaquer » et « Espionner » écarte ces boutons-là.
    expect(MARK_SELECTORS.rival).toContain(":not(.is-ally)");
    expect(MARK_SELECTORS.rival).toMatch(/^button\.rival/);
  });
});
