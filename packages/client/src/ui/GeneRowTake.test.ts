import { MICRO, createPlayer, geneRowOffer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { MutationId } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startBackKey } from "../game/backKey";
import { phone } from "../game/backKey.fixture";
import { geneGrid } from "../game/geneGrid";
import { mountLive } from "../game/liveHooks.fixture";
import { GeneGrid } from "./GeneGrid";
import { GeneRowTake } from "./GeneRowTake";
import { GenesPanel } from "./GenesPanel";
import { StorageHint } from "./StorageHint";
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
const state = { ...base, tier: 4, resources: { sugar: 1_000 * MICRO, bricks: 0, proteins: 0 } };
const rich = { sugar: 10 ** 6 * MICRO, bricks: 0, proteins: 0 };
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
    onOpenStore: () => undefined,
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

  const dots = (start: PlayerState, touched: readonly MutationId[]): readonly string[] => {
    const panel = mountLive(GenesPanel, {
      state: start,
      lang: "fr" as const,
      families: false,
      community: null,
      title: "Gènes",
      help: { text: "La règle.", gesture: "foldHelpGenes" as const },
      onOrder: () => undefined,
      onOpenStore: () => undefined,
    });
    for (const id of touched) {
      const cell = geneGrid(start, [])
        .flatMap((row) => row.cells)
        .find((one) => one.id === id);
      if (cell === undefined) throw new Error("gène absent");
      propsOf(panel.tree(), GeneGrid)?.onTouch(cell);
    }
    const page = renderToStaticMarkup(createElement("div", null, panel.tree() as ReactNode));
    return [...page.matchAll(/data-testid="([\w-]*-dot\b[\w-]*)"/g)].map(([, id]) => id ?? "");
  };

  it("sans aucun gène touché, le point est sur chaque gène ; dès le premier, sur « Prendre » (ADR 0279)", () => {
    const row = takeProps().offer.genes.map((id) => `gene-dot-${id}`);
    expect(row).toHaveLength(4);
    expect([...dots(state, [])].sort()).toEqual([...row].sort());
    expect(dots(state, ["swiftCilia"])).toEqual(["mutation-take-dot"]);
    expect(dots(state, pair)).toEqual(["mutation-take-dot"]);
  });

  it("une ligne trop chère, ou qui attend un organite, n'a aucun point, comme l'onglet", () => {
    const poor = { ...state, resources: { ...state.resources, sugar: 0 } };
    for (const touched of [[], pair]) expect(dots(poor, touched)).toEqual([]);
    const blocked = { ...state, tier: 8, mutations: pair, resources: { ...rich } };
    expect(dots(blocked, [])).toEqual([]);
    expect(html(pair, 0)).not.toContain('data-testid="mutation-take-dot"');
  });

  it("la confirmation définitive ne porte pas de point", () => {
    const view = mountLive(GeneRowTake, takeProps(), attach);
    press(view, "mutation-take");
    expect(part(view.tree(), "mutation-confirm")).toBeDefined();
    expect(propsOf(view.tree(), WaitBadge)).toBeNull();
  });
});

describe("un prix que la réserve ne peut pas contenir (G-13, G-38, ADR 0285)", () => {
  const hintOf = (vacuole: number, onOpenStore: () => void) => {
    const late: PlayerState = {
      ...{ ...state, tier: 11 },
      mutations: ["swiftCilia", "thickWall", "quickDivision", "thrift"],
      organelles: { ...base.organelles, plasmid: 1, vacuole },
    };
    const panel = mountLive(GenesPanel, {
      ...{ state: late, lang: "fr" as const, families: false, community: null, title: "Gènes" },
      help: { text: "La règle.", gesture: "foldHelpGenes" as const },
      ...{ onOrder: () => undefined, onOpenStore },
    });
    const take = propsOf(panel.tree(), GeneRowTake);
    if (take === null) throw new Error("ligne attendue");
    const hint = propsOf(mountLive(GeneRowTake, take).tree(), StorageHint);
    return hint === null ? null : StorageHint(hint);
  };

  it("un prix de gènes plus grand que la réserve mène à la Vacuole", () => {
    const opened = vi.fn();
    const hint = hintOf(10, opened);
    expect(part(hint, "storage-hint")).toBeDefined();
    part(hint, "storage-hint-open")?.props.onClick?.();
    expect(opened).toHaveBeenCalledTimes(1);
    expect(part(hintOf(25, opened), "storage-hint")).toBeUndefined();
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
        onOpenStore: () => undefined,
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

  it("devant « Choix définitif », le retour vaut « Revenir » : aucun gène n'est pris (ADR 0269)", () => {
    const device = phone([], true, startBackKey);
    device.touch();
    const onTake = vi.fn();
    const view = mountLive(GeneRowTake, { ...takeProps(), onTake }, attach);
    press(view, "mutation-take");
    expect(part(view.tree(), "mutation-confirm")).toBeDefined();
    device.back();
    expect(part(view.tree(), "mutation-confirm")).toBeUndefined();
    expect(part(view.tree(), "mutation-take")).toBeDefined();
    expect(onTake).not.toHaveBeenCalled();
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
