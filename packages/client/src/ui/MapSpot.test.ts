import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isValidElement } from "react";
import type { ComponentProps } from "react";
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
