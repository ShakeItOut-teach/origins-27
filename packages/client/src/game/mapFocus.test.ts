import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import {
  clearMapFocus,
  farOnFocus,
  focusCamera,
  focusedSpot,
  hasFreshFocus,
  journalOnFocus,
  leaveFar,
  onMapFocusRequest,
  requestMapFocus,
  takeFreshFocus,
  useFarOnFocus,
  useFocusCamera,
} from "./mapFocus";

/**
 * « Voir sur la carte » depuis un rapport de combat (ADR 0063) : le journal se ferme, l'écran
 * passe à la carte, l'océan s'ouvre, se centre une seule fois sur la case et la marque ; revenir
 * à la vue proche efface la marque.
 */
const SPOT = { x: 12, y: -40 };
const START = { x: 0, y: 0, span: 20 };

afterEach(() => {
  clearMapFocus();
});

describe("le relais « Voir sur la carte »", () => {
  it("une demande ferme le journal et fait passer l'écran à la carte", () => {
    const calls: string[] = [];
    const stop = onMapFocusRequest(
      journalOnFocus(
        (open) => calls.push(`journal ${String(open)}`),
        (view) => calls.push(`écran ${view}`),
      ),
    );
    requestMapFocus(SPOT);
    expect(calls).toEqual(["journal false", "écran map"]);
    stop();
    requestMapFocus(SPOT);
    expect(calls).toHaveLength(2);
  });

  it("une demande ouvre l'océan", () => {
    const far: boolean[] = [];
    const stop = onMapFocusRequest(farOnFocus((value) => far.push(value)));
    requestMapFocus(SPOT);
    stop();
    expect(far).toEqual([true]);
  });

  it("une carte montée après la demande s'ouvre quand même sur l'océan", () => {
    const Probe = () => {
      const [far] = useFarOnFocus();
      return createElement("p", null, far ? "océan" : "goutte");
    };
    expect(renderToStaticMarkup(createElement(Probe))).toContain("goutte");
    requestMapFocus(SPOT);
    expect(renderToStaticMarkup(createElement(Probe))).toContain("océan");
  });

  it("la carte se centre une seule fois sur la case, et la garde marquée", () => {
    expect(focusCamera(START)).toEqual(START);
    requestMapFocus(SPOT);
    expect(hasFreshFocus()).toBe(true);
    expect(focusCamera(START)).toMatchObject({ x: 12, y: -40 });
    expect(takeFreshFocus()).toEqual(SPOT);
    expect(takeFreshFocus()).toBeNull();
    expect(focusCamera(START)).toEqual(START);
    expect(focusedSpot()).toEqual(SPOT);
  });

  it("un océan monté après la demande démarre centré sur la case", () => {
    const Probe = () => {
      const [camera] = useFocusCamera({ x: 1, y: 2 }, 20);
      return createElement("p", null, `${String(camera.x)}:${String(camera.y)}`);
    };
    expect(renderToStaticMarkup(createElement(Probe))).toContain("1:2");
    requestMapFocus(SPOT);
    expect(renderToStaticMarkup(createElement(Probe))).toContain("12:-40");
  });

  it("revenir à la vue proche efface la marque ; s'éloigner la garde", () => {
    const far: boolean[] = [];
    const set = leaveFar((value) => far.push(value));
    requestMapFocus(SPOT);
    set(true);
    expect(focusedSpot()).toEqual(SPOT);
    set(false);
    expect(focusedSpot()).toBeNull();
    expect(far).toEqual([true, false]);
  });
});
