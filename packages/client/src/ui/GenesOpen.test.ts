import { MICRO, createPlayer } from "@o27/core";
import { MUTATION_IDS } from "@o27/data";
import type * as React from "react";
import { createElement, isValidElement } from "react";
import type { ComponentProps, ComponentType, FunctionComponent, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { reopenFirstRow, useFirstRowOpen } from "../game/geneWindow";
import type { Part } from "../game/lazyPart";
import { mountLive } from "../game/liveHooks.fixture";
import type { Lang } from "../game/text";
import { GenesOpen } from "./GenesOpen";
import { GenesOpenSheet } from "./GenesOpenSheet";
import type { OnDemand } from "./OnDemand";
import { walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const nothing = (): void => undefined;
const sheet = (lang: Lang = "fr"): string =>
  renderToStaticMarkup(createElement(GenesOpenSheet, { lang, onGo: nothing, onClose: nothing }));

describe("la fenêtre qui annonce les gènes (ADR 0162)", () => {
  it("annonce la page et mène à elle, d'un seul bouton", () => {
    const html = sheet();
    expect(html).toContain('data-testid="genes-open"');
    expect(html).toContain("Gènes débloqués");
    expect(html).toMatch(/data-testid="genes-open-go"[^>]*>Voir les gènes</);
    expect(html.match(/class="button/g)).toHaveLength(1);
    expect(sheet("en")).toContain("See the genes");
  });

  it("ne propose ni ne nomme aucun gène, ni prix, ni confirmation", () => {
    const html = sheet();
    for (const id of MUTATION_IDS) expect(html).not.toContain(id);
    expect(html).not.toContain("aria-pressed");
    expect(html).not.toContain("mutation-take");
    expect(html).not.toContain("genes-price");
  });

  it("se ferme par la croix et par le voile (G-17)", () => {
    const html = sheet();
    expect(html).toContain('data-testid="glyph-close"');
    expect(html).toContain('data-testid="dialog-backdrop"');
  });

  it("ne passe jamais devant avant d'avoir vu l'écran libre (G-18)", () => {
    expect(
      renderToStaticMarkup(createElement(GenesOpen, { lang: "fr", season: 0, onGo: nothing })),
    ).toBe("");
  });
});

type SheetProps = ComponentProps<typeof GenesOpenSheet>;
type SheetDialog = ReactElement<{
  readonly children: (titleId: string, textId: string) => unknown;
}>;
interface Touched {
  readonly onClick?: () => void;
  readonly "data-testid"?: string;
}
type Asked = ComponentProps<typeof OnDemand<SheetProps>>;

function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

const T0 = 1_800_000_000_000;
const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
const state = { ...base, tier: 2, resources: { sugar: 1_000 * MICRO, bricks: 0, proteins: 0 } };

describe("l'annonce des gènes, touchée ou en panne (ADR 0162, F-05)", () => {
  let veiled = true;
  let tellScreen: () => void = nothing;
  beforeEach(() => {
    reopenFirstRow();
    veiled = true;
    vi.stubGlobal("document", { querySelector: () => (veiled ? {} : null), body: {} });
    vi.stubGlobal(
      "MutationObserver",
      class {
        constructor(tell: () => void) {
          tellScreen = tell;
        }
        observe = nothing;
        disconnect = nothing;
      },
    );
  });
  afterEach(() => {
    countGesturesOn(null);
    vi.unstubAllGlobals();
  });

  it("le bouton de l'annonce la ferme et mène à la rubrique", () => {
    veiled = false;
    const went: string[] = [];
    const view = mountLive(GenesOpen, {
      lang: "fr",
      season: state.seasonStart,
      onGo: (...to: readonly string[]) => went.push(to.join()),
    });
    const announced = mountLive(
      () => useFirstRowOpen(state, { tab: "cell", rubric: null }, true),
      null,
    );
    const shelf = memory();
    countGesturesOn(shelf);
    const shown = mountLive(GenesOpenSheet, (view.tree() as ReactElement<SheetProps>).props);
    const inside = (shown.tree() as SheetDialog).props.children("titre", "texte");
    const button = (walk(inside) as ReactElement<Touched>[]).find(
      (one) => one.props["data-testid"] === "genes-open-go",
    );
    if (button?.props.onClick === undefined) throw new Error("bouton absent");
    button.props.onClick();
    expect(went).toEqual(["evolve,genes"]);
    expect(announced.tree()).toBe(false);
    expect(pendingGestures(shelf)).toEqual({ genesOpen: 1, genesOpenGo: 1 });
  });

  it("la panne de l'annonce attend l'écran libre, et sa fermeture ferme l'annonce (G-18)", () => {
    const start = vi.fn(() => Promise.resolve());
    const missing: Part<ComponentType<SheetProps>> = {
      read: () => ({ status: "failed", tries: 1 }),
      subscribe: () => nothing,
      start,
    };
    vi.stubGlobal("window", { addEventListener: nothing, removeEventListener: nothing });
    const announced = mountLive(
      () => useFirstRowOpen(state, { tab: "cell", rubric: null }, true),
      null,
    );
    const view = mountLive(GenesOpen, { lang: "fr", season: state.seasonStart, onGo: nothing });
    expect(view.tree()).toBeNull();
    expect(announced.tree()).toBe(true);

    veiled = false;
    tellScreen();
    const lazy = view.tree() as ReactElement<SheetProps, FunctionComponent<SheetProps>>;
    expect(isValidElement(lazy)).toBe(true);
    const asked = lazy.type(lazy.props) as ReactElement<Asked, FunctionComponent<Asked>>;
    expect(asked.props.sheet).toBe(true);
    const broken = mountLive(asked.type, { ...asked.props, part: missing });
    expect(start).toHaveBeenCalledTimes(1);
    const panel = broken.tree() as ReactElement<{
      readonly testId: string;
      readonly close: { readonly onClose: () => void };
    }>;
    expect(panel.props.testId).toBe("on-demand-failed");
    panel.props.close.onClose();
    expect(announced.tree()).toBe(false);
  });
});
