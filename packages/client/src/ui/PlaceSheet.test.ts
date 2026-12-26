import { capacity, createPlayer, placeOffer, visiblePlaces } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { sent, trip, troopPlayer } from "../game/sorties.fixture";
import { PlaceSheet } from "./PlaceSheet";

const NOW = 1_800_000_000_000;
const noop = (): void => undefined;
const refused = (): boolean => false;

describe("la fiche d'un lieu", () => {
  it("sans énergie, la raison du bouton éteint vient juste dessous (G-13)", () => {
    const state = { ...createPlayer(7, NOW, NOW, { worldSeed: 27, slot: 4 }), energy: 0 };
    const place = visiblePlaces(27, 4)[0];
    if (place === undefined) throw new Error("un lieu attendu");
    const html = renderToStaticMarkup(
      createElement(PlaceSheet, { state, place, lang: "fr", onClose: noop, onOrder: refused }),
    );
    expect(html).toMatch(
      /data-testid="place-send"[^>]*>[^<]*<\/button><p[^>]*data-testid="place-status"/,
    );
  });

  it("prévient quand une récolte en route va remplir la réserve", () => {
    const places = visiblePlaces(27, 4);
    const [first] = places;
    if (first === undefined) throw new Error("un lieu attendu");
    const { resource, loot } = placeOffer(first);
    const second = places.slice(1).find((place) => placeOffer(place).resource === resource);
    if (second === undefined) throw new Error("deux lieux de la même ressource attendus");
    const base = troopPlayer();
    const room = Math.max(loot, placeOffer(second).loot);
    const home = {
      ...base,
      resources: { ...base.resources, [resource]: capacity(base, resource) - room },
    };
    const sheet = (state: typeof home): string =>
      renderToStaticMarkup(
        createElement(PlaceSheet, {
          state,
          place: second,
          lang: "fr",
          onClose: noop,
          onOrder: refused,
        }),
      );
    expect(sheet(home)).not.toContain('data-testid="place-warning"');
    expect(sheet(sent(home, trip(0)))).toContain('data-testid="place-warning"');
  });
});
