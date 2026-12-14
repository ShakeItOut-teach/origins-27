import {
  DAY_MS,
  applyOrder,
  createPlayer,
  humanCard,
  isAlly,
  nearRivals,
  partyOf,
  withCrowd,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { outOfReach } from "../game/blocked";
import { MARK_SELECTORS } from "../game/tutorialMarks";
import { RivalsView } from "./RivalsView";

/**
 * Demande du propriétaire du 10/12/2026 : le tuto « Attaquer un rival » le menait vers son plus
 * proche voisin, devenu son allié, qu'on ne peut pas attaquer. « Il faut éviter de proposer cela
 * dans ce cas. »
 */
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 12 * DAY_MS;

/** Un joueur entré dans l'alliance de son plus proche voisin, ses Jonctions bâties (ADR 0104). */
function allied(): PlayerState {
  const start = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  const base: PlayerState = {
    ...start,
    tier: 9,
    organelles: { ...start.organelles, junctions: 1 },
  };
  const banner = nearRivals(base).find((rival) => rival.banner !== null)?.banner;
  if (banner === undefined || banner === null) throw new Error("un voisin à bannière attendu");
  const joined = applyOrder(base, { type: "joinAlliance", banner }, NOW);
  if (!joined.ok) throw new Error(`entrée refusée : ${joined.error}`);
  return joined.state;
}

/** Le joueur allié, avec en plus une espèce humaine du palier 5 parmi ses voisins non alliés. */
function besideYoung(): { state: PlayerState; young: string } {
  const state = allied();
  const near = nearRivals(state).find((rival) => !isAlly(state, rival));
  if (near === undefined) throw new Error("un voisin non allié attendu");
  const born = createPlayer(8, SEASON, NOW, { worldSeed: 27, slot: Number(near.id.slice(2)) });
  const card = humanCard({ ...born, tier: 5, troops: partyOf({ hunter: 20 }), shieldUntil: 0 });
  return {
    state: withCrowd(state, { cards: [card] }),
    young: near.id,
  };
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
      expect(classes.includes("is-out")).toBe(isAlly(state, rival));
    }
    // Le repère des tutos « Attaquer » et « Espionner » écarte ces boutons-là.
    expect(MARK_SELECTORS.rival).toContain(":not(.is-out)");
    expect(MARK_SELECTORS.rival).toMatch(/^button\.rival/);
  });

  // 10/12/2026 : « Même problème si le joueur n'est pas attaquable car trop jeune. »
  it("une espèce humaine trop jeune est marquée elle aussi, comme tout rival hors d'atteinte", () => {
    const { state, young } = besideYoung();
    const html = renderToStaticMarkup(
      createElement(RivalsView, { state, lang: "fr", onOrder: () => false }),
    );
    const list = buttons(html);
    const rivals = nearRivals(state);
    const human = rivals.find((rival) => rival.id === young);
    expect(human?.human).toBe(true);
    expect(list.find((button) => button.id === young)?.classes).toContain("is-out");
    for (const rival of rivals) {
      const classes = list.find((button) => button.id === rival.id)?.classes ?? [];
      expect(classes.includes("is-out")).toBe(outOfReach(state, rival));
    }
  });
});
