import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import {
  clearMapFocus,
  focusedSpot,
  hasFreshFocus,
  mapTabOnFocus,
  onMapFocusRequest,
  requestMapCenter,
  requestMapFocus,
  takeFreshFocus,
  useFocusSpot,
} from "./mapFocus";

/**
 * « Voir sur la carte » depuis un rapport de combat (ADR 0063) : l'onglet Carte s'ouvre,
 * la coupe prend la case une seule fois et la garde marquée (ADR 0141).
 */
const SPOT = { x: 12, y: -40 };

afterEach(() => {
  clearMapFocus();
});

describe("le relais « Voir sur la carte »", () => {
  it("une demande ouvre l'onglet Carte, une fois par demande", () => {
    const calls: string[] = [];
    const stop = onMapFocusRequest(
      mapTabOnFocus((tab, rubric) => calls.push(`onglet ${tab}, rubrique ${rubric}`)),
    );
    requestMapFocus(SPOT);
    expect(calls).toEqual(["onglet map, rubrique chart"]);
    stop();
    requestMapFocus(SPOT);
    expect(calls).toHaveLength(1);
  });

  it("la carte prend la case une seule fois, et la garde marquée", () => {
    requestMapFocus(SPOT);
    expect(hasFreshFocus()).toBe(true);
    expect(takeFreshFocus()).toEqual(SPOT);
    expect(takeFreshFocus()).toBeNull();
    expect(focusedSpot()).toEqual(SPOT);
  });

  it("la case attend la coupe tant qu’elle n’est pas montée", () => {
    const seen: string[] = [];
    const shown = (spot: { readonly x: number; readonly y: number }): void => {
      seen.push(`${String(spot.x)}:${String(spot.y)}`);
    };
    const Probe = () => {
      useFocusSpot(shown);
      return createElement("p", null, "coupe");
    };
    requestMapFocus(SPOT);
    // Le rendu côté serveur ne joue pas les effets : la case attend la coupe montée.
    expect(renderToStaticMarkup(createElement(Probe))).toContain("coupe");
    expect(hasFreshFocus()).toBe(true);
    expect(seen).toEqual([]);
  });

  it("un simple cadrage ouvre l'océan et le centre, sans marque, puis s'oublie (ADR 0102)", () => {
    let asked = 0;
    const stop = onMapFocusRequest(() => {
      asked += 1;
    });
    requestMapCenter(SPOT);
    stop();
    expect(asked).toBe(1);
    expect(focusedSpot()).toBeNull();
    expect(hasFreshFocus()).toBe(true);
    expect(takeFreshFocus()).toEqual(SPOT);
    expect(hasFreshFocus()).toBe(false);
    expect(focusedSpot()).toBeNull();
  });
});
