import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement, isValidElement } from "react";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { propsOf, walk } from "./heldHooks.fixture";
import { MapHome } from "./MapHome";
import { MapMarks } from "./MapMarks";
import { state } from "./mapView.fixture";
import { MapSpot } from "./MapSpot";

const noop = (): void => undefined;
const seen = vi.fn();

type Focusable = { readonly onFocus?: (event: unknown) => void };

function focus(node: unknown, keyboard: boolean): void {
  const target = walk(node).find(({ type }) => type === "button");
  if (!isValidElement<Focusable>(target)) throw new Error("aucun bouton");
  target.props.onFocus?.({
    currentTarget: { matches: (selector: string) => selector === ":focus-visible" && keyboard },
  });
}

const spot: ComponentProps<typeof MapSpot> = {
  x: 1,
  y: 2,
  id: "o:1",
  testId: "cut-target-rival",
  side: "pve",
  art: "",
  name: "Nira",
  voice: "Nira",
  label: "below",
  level: null,
  resting: null,
  timed: false,
  trip: null,
  onOpen: noop,
  onSeen: seen,
};

beforeEach(() => {
  seen.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const labelOf = (more: Partial<ComponentProps<typeof MapSpot>>): string => {
  const html = renderToStaticMarkup(createElement(MapSpot, { ...spot, ...more }));
  return html.slice(html.indexOf('class="map-label'));
};

const markOf = (more: Partial<ComponentProps<typeof MapSpot>>): string => {
  const html = renderToStaticMarkup(createElement(MapSpot, { ...spot, ...more }));
  return /class="map-ring-rest".*?data-icon="([a-z]+)"/i.exec(html)?.[1] ?? "";
};

const way = { icon: "approach", text: "3 min 53", voice: "" } as const;
const clash = { icon: "clash", text: "", voice: "" } as const;

describe("le temps sous une cible", () => {
  it("dans la goutte, le temps remplace le nom, son icône à 20 px", () => {
    for (const [more, icon] of [
      [{ trip: way }, "approach"],
      [{ resting: "3 min 53" }, "rest"],
    ] as const) {
      const label = labelOf({ timed: true, ...more });
      expect(label).toContain("3 min 53");
      expect(label).not.toContain("Nira");
      expect(label).toMatch(/<svg[^>]*width="20"/);
      expect(label).toContain(`data-icon="${icon}"`);
      expect(markOf({ timed: true, ...more })).toBe("");
    }
    expect(labelOf({ timed: true })).toContain("Nira");
  });

  it("dans la goutte aussi, au combat, la cible garde son nom et montre le choc", () => {
    expect(labelOf({ timed: true, trip: clash })).toContain("Nira");
    expect(markOf({ timed: true, trip: clash })).toBe("clash");
  });

  it("dans l'océan, un nom dressé garde son temps dessous, avec son icône", () => {
    const label = labelOf({ trip: way });
    expect(label).toContain("Nira");
    expect(label).toMatch(/data-icon="approach".*3 min 53/);
    expect(labelOf({ resting: "3 min" })).not.toContain("3 min");
    expect(markOf({ resting: "3 min" })).toBe("rest");
  });
});

describe("le focus au bord de la carte", () => {
  it("un être au bord : le clavier y mène la vue, la souris ne la déplace pas", () => {
    focus(MapSpot(spot), false);
    expect(seen).not.toHaveBeenCalled();
    focus(MapSpot(spot), true);
    expect(seen).toHaveBeenCalledOnce();
  });

  it("le focus au clavier sur sa cellule ou sur la marque hors de l'écran y mène la carte", () => {
    const mark = { x: 60, y: -90 };
    const home = MapHome({
      state,
      lang: "fr",
      size: "icon",
      x: -98,
      y: 79,
      label: "",
      testId: "map-home-ocean",
      onOpen: noop,
      onSeen: seen,
    });
    const marks = MapMarks({ state, lang: "fr", mark, onMove: noop, onSeen: seen });
    const [, marked] = walk(marks);
    const drawn = (marked?.type as (props: unknown) => unknown)(marked?.props);
    for (const node of [home, drawn]) {
      seen.mockClear();
      focus(node, false);
      expect(seen).not.toHaveBeenCalled();
      focus(node, true);
      expect(seen).toHaveBeenCalledOnce();
    }
    expect(seen).toHaveBeenLastCalledWith(mark);
    expect(propsOf(marks, MapSpot)).toBeNull();
  });
});
