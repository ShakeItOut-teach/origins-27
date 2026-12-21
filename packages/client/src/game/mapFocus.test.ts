import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import {
  focusMove,
  mapTabOnFocus,
  onMapFocusRequest,
  requestMapCenter,
  requestMapFocus,
  takeFreshFocus,
  useFocusSpot,
} from "./mapFocus";

/**
 * « Voir sur la carte » depuis un rapport de combat (ADR 0063) : l'onglet Carte s'ouvre,
 * la coupe prend la case une seule fois, marquée ou non (ADR 0143).
 */
const SPOT = { x: 12, y: -40 };

afterEach(() => {
  takeFreshFocus();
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

  it("la carte prend la case une seule fois, marquée", () => {
    requestMapFocus(SPOT);
    expect(takeFreshFocus()).toEqual({ spot: SPOT, marked: true });
    expect(takeFreshFocus()).toBeNull();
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
    expect(seen).toEqual([]);
    expect(takeFreshFocus()).toEqual({ spot: SPOT, marked: true });
  });

  it("la coupe ne marque que la case d'un rapport ; un cadrage centre sans marque (T1-43)", () => {
    expect(focusMove(false, "o:12", true)).toEqual({ kind: "center" });
    expect(focusMove(false, null, false)).toEqual({ kind: "center" });
    expect(focusMove(true, "o:12", true)).toEqual({ kind: "open", id: "o:12" });
    expect(focusMove(true, null, true)).toEqual({ kind: "mark" });
    expect(focusMove(true, null, false)).toBeNull();
  });

  it("un simple cadrage ouvre l'océan et le centre, sans marque, puis s'oublie (ADR 0102)", () => {
    let asked = 0;
    const stop = onMapFocusRequest(() => {
      asked += 1;
    });
    requestMapCenter(SPOT);
    stop();
    expect(asked).toBe(1);
    expect(takeFreshFocus()).toEqual({ spot: SPOT, marked: false });
    expect(takeFreshFocus()).toBeNull();
  });
});
