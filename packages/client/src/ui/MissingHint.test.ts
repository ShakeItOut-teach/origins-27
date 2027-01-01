import { MICRO, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { setScience } from "../game/text";
import { MissingHint } from "./MissingHint";

afterEach(() => {
  setScience(true);
});

/** Un joueur du chapitre III : de l'ATP qui vient seul, pas encore de Réticulum. */
function player(over: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, 0, 1000);
  return {
    ...base,
    tier: 2,
    organelles: { ...base.organelles, mitochondrion: 2, vacuole: 2 },
    resources: { sugar: 0, bricks: 0, proteins: 0 },
    ...over,
  };
}

const words = (state: PlayerState): string =>
  renderToStaticMarkup(
    createElement(MissingHint, {
      state,
      cost: { sugar: 20 * MICRO, bricks: 20 * MICRO, proteins: 0 },
      lang: "fr",
    }),
  ).replace(/<[^>]*>/g, " ");

describe("ce qui manque, où le trouver et dans combien de temps", () => {
  it("rien ne produit les lipides : le refus nomme l'organite à bâtir", () => {
    setScience(false);
    const text = words(player());
    expect(text).toContain("à bâtir pour en produire\u00A0: Fabrique");
    expect(text).not.toContain("payable dans");
    expect(text).not.toContain("Il manque");
  });

  it("le Réticulum en chantier : tout arrive seul, « payable dans … »", () => {
    const text = words(
      player({
        construction: {
          organelle: "ribosome",
          toLevel: 1,
          endsAt: 31_000,
          durationMs: 31_000,
          helped: false,
        },
      }),
    );
    expect(text).toContain("payable dans");
    expect(text).not.toContain("à bâtir");
  });
});
