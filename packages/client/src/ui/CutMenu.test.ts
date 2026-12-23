import { createPlayer, DAY_MS } from "@o27/core";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CUT_MENU_LABELS, cutMenuEntries } from "../game/cutMenu";
import type { CutView } from "../game/cutMemory";
import { translate } from "../game/text";
import { CutMenu } from "./CutMenu";
import type { PopItem } from "./PopMenu";

const SEASON = 1_800_000_000_000;
const state = {
  ...createPlayer(7, SEASON, SEASON + 5 * DAY_MS, { worldSeed: 27, slot: 4 }),
  tier: 9,
};

const menu = (view: CutView): string =>
  renderToStaticMarkup(
    createElement(CutMenu, {
      lang: "fr",
      state,
      view,
      anchor: {} as HTMLElement,
      onChoose: () => undefined,
      onClose: () => undefined,
    }),
  );

/** Le menu de la carte (ADR 0143) : un menu de boutons ronds, chacun nommé à voix haute. */
describe("le menu de la carte", () => {
  it("un rôle menu, son nom, et un bouton nommé par entrée (F-11)", () => {
    for (const view of ["cut", "table"] as const) {
      const html = menu(view);
      const entries = cutMenuEntries(state, view);
      expect(html).toContain('role="menu"');
      expect(html).toContain(`aria-label="${translate("fr", "cut.menu")}"`);
      expect(html.match(/role="menuitem"/g)).toHaveLength(entries.length);
      // Chaque entrée est un bouton icône (G-10), lu par sa sorte et non par sa classe.
      expect(html.match(/data-kind="icon"/g)).toHaveLength(entries.length);
      for (const entry of entries) {
        expect(html).toContain(`aria-label="${translate("fr", CUT_MENU_LABELS[entry])}"`);
        expect(html).toContain(`data-testid="cut-menu-${entry}"`);
      }
    }
  });
});

describe("le focus, une entrée du menu de la carte choisie", () => {
  const said: string[] = [];

  class Focusable {
    constructor(readonly name: string) {}
    focus(options?: FocusOptions): void {
      said.push(`${this.name}${options?.preventScroll === true ? " sans défiler" : ""}`);
    }
  }

  function choose(view: CutView, entry: string): string[] {
    said.length = 0;
    const frames: (() => void)[] = [];
    vi.stubGlobal("HTMLElement", Focusable);
    vi.stubGlobal("requestAnimationFrame", (run: () => void) => frames.push(run));
    vi.stubGlobal("document", {
      querySelector: (selector: string) =>
        selector === '[aria-modal="true"]' ? null : new Focusable(selector),
    });
    const rendered = CutMenu({
      lang: "fr",
      state,
      view,
      anchor: new Focusable("bouton du menu") as unknown as HTMLElement,
      onChoose: (chosen) => said.push(`choix ${chosen}`),
      onClose: () => undefined,
    }) as ReactElement<{ readonly items: readonly PopItem[] }>;
    rendered.props.items.find((item) => item.key === entry)?.onClick();
    for (const frame of frames) frame();
    return said;
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("le déménagement : au bouton qui a ouvert le menu, avant que la fiche s'ouvre (F-12)", () => {
    expect(choose("cut", "move")).toEqual(["bouton du menu", "choix move"]);
  });

  it("une vue : au bouton de la vue qui s'ouvre (F-11)", () => {
    expect(choose("cut", "table")).toEqual([
      "choix table",
      '[data-testid="cut-table-back"] sans défiler',
    ]);
    expect(choose("table", "cut")).toEqual(["choix cut", '[data-testid="map-home"] sans défiler']);
  });
});
