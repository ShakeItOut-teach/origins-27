import { DAY_MS, createPlayer, oceanPredators } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PARTY, sent, troopPlayer } from "../game/sorties.fixture";
import { translate } from "../game/text";
import { TameAction } from "./TameAction";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 12 * DAY_MS;

/** Un joueur du palier 8, son Symbiosome au niveau donné. */
function player(symbiosome: number): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 3, slot: 4 });
  return { ...base, tier: 8, organelles: { ...base.organelles, symbiosome } };
}

const party = Object.fromEntries(
  TROOP_IDS.map((troop, index) => [troop, index === 0 ? 5 : 0]),
) as Record<TroopId, number>;

function render(state: PlayerState, predator = "p:1:2:3", group = party): string {
  return renderToStaticMarkup(
    createElement(TameAction, {
      state,
      lang: "fr",
      tame: {
        label: "Apprivoiser",
        note: "",
        order: (given) => ({ type: "tamePredator", predator, party: given }),
      },
      party: group,
      blocked: null,
      onOrder: () => true,
      onLeave: () => undefined,
    }),
  );
}

describe("apprivoiser demande le Symbiosome, et le dit avant qu'on touche (ADR 0104)", () => {
  it("sans Symbiosome : bouton éteint, le refus le nomme en lien", () => {
    const html = render(player(0));
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*data-testid="prey-tame"/);
    expect(html).toContain('data-testid="need-symbiosome"');
  });

  it("Symbiosome bâti : le bouton s'allume, pas de refus", () => {
    const html = render(player(1));
    expect(html).not.toMatch(/<button[^>]*disabled=""[^>]*data-testid="prey-tame"/);
    expect(html).not.toContain("missing-buildings");
  });
});

describe("un seul apprivoisement à la fois (ADR 0161)", () => {
  it("un groupe déjà parti apprivoiser : bouton éteint, et la fiche dit pourquoi", () => {
    const state = troopPlayer();
    const [first = "", second = ""] = oceanPredators(state.worldSeed, state.now)
      .filter((predator) => predator.zone <= state.zone)
      .map((predator) => predator.id);
    const free = render(state, second, PARTY);
    expect(free).not.toMatch(/<button[^>]*disabled=""[^>]*data-testid="prey-tame"/);
    const taming = sent(state, { type: "tamePredator", predator: first, party: PARTY });
    const html = render(taming, second, PARTY);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*data-testid="prey-tame"/);
    expect(html).toContain(translate("fr", "state.alreadyTaming"));
    const hunting = sent(state, { type: "huntPredator", predator: first, party: PARTY });
    expect(render(hunting, second, PARTY)).not.toContain(translate("fr", "state.alreadyTaming"));
  });
});
