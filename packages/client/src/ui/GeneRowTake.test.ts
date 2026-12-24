import { MICRO, createPlayer, geneRowOffer } from "@o27/core";
import type { MutationId } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { GeneRowTake } from "./GeneRowTake";
import { GenesPanel } from "./GenesPanel";
import { WaitBadge } from "./WaitBadge";
import { propsOf, walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

interface Marked {
  readonly ref?: { current: unknown };
  readonly id?: string;
  readonly role?: string;
  readonly tabIndex?: number;
  readonly children?: unknown;
  readonly onClick?: () => void;
  readonly "data-testid"?: string;
  readonly "aria-labelledby"?: string;
  readonly "aria-describedby"?: string;
}

const T0 = 1_800_000_000_000;
const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
const state = { ...base, tier: 2, resources: { sugar: 1_000 * MICRO, bricks: 0, proteins: 0 } };
const body = { name: "body" };
let active: unknown = body;
let preventScroll = true;

const marked = (tree: unknown): ReactElement<Marked>[] => walk(tree) as ReactElement<Marked>[];
const part = (tree: unknown, id: string): ReactElement<Marked> | undefined =>
  marked(tree).find((one) => one.props["data-testid"] === id);

const alive = new Map<string, object>();
function attach(tree: unknown): void {
  const seen = new Set<string>();
  for (const { props } of marked(tree)) {
    const id = props["data-testid"];
    if (id === undefined || props.ref === undefined) continue;
    seen.add(id);
    const node = alive.get(id) ?? {
      focus: (options?: FocusOptions) => {
        active = id;
        preventScroll &&= options?.preventScroll === true;
      },
    };
    alive.set(id, node);
    props.ref.current = node;
  }
  for (const id of [...alive.keys()]) if (!seen.has(id)) alive.delete(id);
}

const pair: readonly MutationId[] = ["swiftCilia", "thickWall"];
function takeProps(picks: readonly MutationId[] = pair) {
  const offer = geneRowOffer(state);
  if (offer === null) throw new Error("aucune ligne");
  return {
    state,
    lang: "fr" as const,
    offer,
    picks,
    onPicks: () => undefined,
    onTake: () => undefined,
  };
}
const press = (view: { readonly tree: () => unknown }, id: string): void => {
  if (active === id) active = body;
  part(view.tree(), id)?.props.onClick?.();
  view.tree();
};

beforeEach(() => {
  active = body;
  preventScroll = true;
  alive.clear();
  vi.stubGlobal("document", {
    get activeElement() {
      return active;
    },
    body,
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("le point or des gènes se pose sur ce qu'il faut toucher (ADR 0177)", () => {
  const html = (picks: readonly MutationId[], sugar = state.resources.sugar): string => {
    const props = takeProps(picks);
    const purse = { ...state, resources: { ...state.resources, sugar } };
    return renderToStaticMarkup(createElement(GeneRowTake, { ...props, state: purse }));
  };

  it("tant qu'il manque un gène, le point est devant la consigne ; ensuite, sur « Prendre »", () => {
    for (const picks of [[], ["swiftCilia"]] as const) {
      expect(html(picks)).toContain('data-testid="genes-pick-dot"');
      expect(html(picks)).not.toContain('data-testid="mutation-take-dot"');
    }
    expect(html(pair)).toContain('data-testid="mutation-take-dot"');
    expect(html(pair)).not.toContain('data-testid="genes-pick-dot"');
  });

  it("une ligne trop chère n'a aucun point, comme l'onglet", () => {
    for (const picks of [[], pair]) expect(html(picks, 0)).not.toContain("wait-dot");
  });

  it("la confirmation définitive ne porte pas de point", () => {
    const view = mountLive(GeneRowTake, takeProps(), attach);
    press(view, "mutation-take");
    expect(part(view.tree(), "mutation-confirm")).toBeDefined();
    expect(propsOf(view.tree(), WaitBadge)).toBeNull();
  });
});

describe("la confirmation des gènes au clavier (F-11)", () => {
  it("la confirmation des gènes : le focus va à Revenir, revient sur Prendre, et reste dans la rubrique après la prise", () => {
    const view = mountLive(GeneRowTake, takeProps(), attach);
    expect(active).toBe(body);
    active = "mutation-take";
    press(view, "mutation-take");
    expect(active).toBe("genes-back");
    press(view, "genes-back");
    expect(active).toBe("mutation-take");
    expect(preventScroll).toBe(true);

    const orders: unknown[] = [];
    alive.clear();
    const panel = mountLive(
      GenesPanel,
      {
        state,
        lang: "fr" as const,
        families: false,
        community: null,
        title: "Gènes",
        help: { text: "La règle.", gesture: "foldHelpGenes" as const },
        onOrder: (order: unknown) => orders.push(order),
      },
      attach,
    );
    expect(part(panel.tree(), "genes")?.props.tabIndex).toBe(-1);
    active = "mutation-confirm";
    propsOf(panel.tree(), GeneRowTake)?.onTake(pair);
    expect(orders).toHaveLength(1);
    expect(active).toBe("genes");
    expect(preventScroll).toBe(true);
  });

  it("toucher un gène pendant la confirmation ne déplace pas le focus", () => {
    const view = mountLive(GeneRowTake, takeProps(), attach);
    press(view, "mutation-take");
    active = "gene-digestivePouch";
    view.set(takeProps(["swiftCilia", "digestivePouch"]));
    expect(part(view.tree(), "genes-take")).toBeDefined();
    expect(active).toBe("gene-digestivePouch");
  });

  it("la confirmation est un groupe nommé par son titre", () => {
    const view = mountLive(GeneRowTake, takeProps(), attach);
    press(view, "mutation-take");
    const group = part(view.tree(), "genes-sure");
    expect(group?.props.role).toBe("group");
    const text = (id: string | undefined): unknown =>
      marked(view.tree()).find((one) => id !== undefined && one.props.id === id)?.props.children;
    expect(text(group?.props["aria-labelledby"])).toBe("Choix définitif");
    expect(text(group?.props["aria-describedby"])).toContain("ne pourront plus être pris");
  });
});
