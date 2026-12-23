import { MICRO, createPlayer, maxTrainable, partyOf } from "@o27/core";
import type { Party, PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import type * as React from "react";
import { isValidElement } from "react";
import type { ReactElement, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LAST_BIRTH_KEY } from "../game/birthMemory";
import type { Asked } from "../game/centrosomeView";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { ArmyFolds } from "./ArmyFolds";
import { CentrosomePanel } from "./CentrosomePanel";
import { TroopBar } from "./TroopBar";
import { TroopCount } from "./TroopCount";
import { TroopFold } from "./TroopFold";
import { TroopTile } from "./TroopTile";
import { TroopTiles } from "./TroopTiles";

const slots: unknown[] = [];
let at = 0;
vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  useState: (first: unknown) => {
    const key = at++;
    if (!(key in slots))
      slots[key] = typeof first === "function" ? (first as () => unknown)() : first;
    return [slots[key], (next: unknown) => (slots[key] = next)];
  },
  useRef: (first: unknown) => {
    const key = at++;
    if (!(key in slots)) slots[key] = { current: first };
    return slots[key];
  },
  useEffect: () => undefined,
  useLayoutEffect: () => undefined,
  useId: () => "aide",
  useMemo: (make: () => unknown) => make(),
}));

const T0 = 1_800_000_000_000;
const nothing = (): void => undefined;

function player(troops: Partial<Party>, amount = 100_000): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    ...{ tier: 8, troopRank: 2, troops: partyOf(troops) },
    organelles: { ...base.organelles, nursery: 3 },
    resources: { sugar: amount * MICRO, bricks: amount * MICRO, proteins: amount * MICRO },
  };
}

interface Anything {
  readonly children?: ReactNode;
  readonly "data-testid"?: string;
  readonly "aria-pressed"?: boolean;
  readonly onClick?: () => void;
}
const stateless = [TroopTiles, TroopTile, TroopCount, TroopFold] as readonly unknown[];

function walk(node: unknown, found: ReactElement<Anything>[] = []): ReactElement<Anything>[] {
  if (Array.isArray(node)) node.forEach((child) => walk(child, found));
  else if (isValidElement<Anything>(node)) {
    found.push(node);
    const draw = node.type as (props: Anything) => ReactNode;
    walk(stateless.includes(node.type) ? draw(node.props) : node.props.children, found);
  }
  return found;
}

const byId = (tree: ReactElement<Anything>[], id: string): Anything => {
  const node = tree.find((one) => one.props["data-testid"] === id);
  if (node === undefined) throw new Error(`absent : ${id}`);
  return node.props;
};

function memory(kept?: string) {
  const items = new Map(kept === undefined ? [] : [[LAST_BIRTH_KEY, JSON.stringify(kept)]]);
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

function screen(opened: PlayerState) {
  const sent: Order[] = [];
  const field = { focus: vi.fn(), select: vi.fn() };
  const render = (state: PlayerState = opened) => {
    at = 0;
    const tree = walk(
      CentrosomePanel({
        ...{ state, lang: "fr" as const },
        onOrder: (order) => sent.push(order),
        onResearch: nothing,
        onOpenStore: nothing,
      }),
    );
    const bar = tree.find((node) => node.type === TroopBar)?.props as unknown as Parameters<
      typeof TroopBar
    >[0];
    bar.fieldRef.current = field as unknown as HTMLInputElement;
    return { tree, bar };
  };
  return { sent, field, render };
}

const shelf = memory();
beforeEach(() => {
  slots.length = 0;
  shelf.items.clear();
  countGesturesOn(shelf);
});
afterEach(() => {
  countGesturesOn(null);
  vi.unstubAllGlobals();
});

describe("la dernière cellule fille qu'on a fait naître", () => {
  it("la dernière retenue sur l'appareil est choisie à l'ouverture", () => {
    vi.stubGlobal("window", { localStorage: memory("guardian") });
    const { tree, bar } = screen(player({ toxic: 3 })).render();
    expect(byId(tree, "troop-pick-guardian")["aria-pressed"]).toBe(true);
    expect(byId(tree, "troop-pick-toxic")["aria-pressed"]).toBe(false);
    expect(bar.troop).toBe("guardian");
  });

  it("une naissance lancée est retenue", () => {
    const device = memory();
    vi.stubGlobal("window", { localStorage: device });
    const { sent, render } = screen(player({ toxic: 3 }));
    render().bar.onAsked({ text: "20", by: "typed" });
    render().bar.onLaunch();
    expect(device.items.get(LAST_BIRTH_KEY)).toBe('"toxic"');
    expect(sent).toEqual([{ type: "trainTroop", troop: "toxic", count: 20 }]);
    expect(render().bar.asked).toEqual({ text: "1", by: "one" });
  });

  it("une naissance sur la cellule retenue compte `birthLast` ; après un toucher de case, non", () => {
    vi.stubGlobal("window", { localStorage: memory("guardian") });
    const one = screen(player({ toxic: 3 }));
    one.render().bar.onLaunch();
    expect(pendingGestures(shelf)).toMatchObject({ birthLast: 1 });
    byId(one.render().tree, "troop-pick-guardian").onClick?.();
    one.render().bar.onLaunch();
    expect(pendingGestures(shelf)).toMatchObject({ birthLast: 1 });
  });

  it("rien de retenu : aucune naissance ne compte `birthLast`", () => {
    vi.stubGlobal("window", { localStorage: memory() });
    screen(player({ toxic: 3 }))
      .render()
      .bar.onLaunch();
    expect(pendingGestures(shelf)).not.toHaveProperty("birthLast");
  });
});

describe("écran ouvert", () => {
  it("une naissance venue d'ailleurs ne change ni les cases, ni la cellule choisie, ni le nombre", () => {
    const { render } = screen(player({ scout: 9 }));
    const tiles = (tree: ReactElement<Anything>[]) =>
      tree.flatMap(({ props }) => props["data-testid"]?.match(/^troop-pick-\w+$/) ?? []);
    const before = render();
    before.bar.onAsked({ text: "37", by: "typed" });
    const after = render(player({ scout: 9, toxic: 1 }));
    expect(tiles(after.tree)).toEqual(tiles(before.tree));
    expect([after.bar.troop, after.bar.asked.text]).toEqual(["scout", "37"]);
  });
});

describe("les touchers", () => {
  it("toucher une autre case la choisit et remet le nombre à 1", () => {
    const { field, render } = screen(player({ toxic: 3 }));
    render().bar.onAsked({ text: "37", by: "typed" });
    byId(render().tree, "troop-pick-toxic").onClick?.();
    expect(render().bar.asked.text).toBe("37");
    byId(render().tree, "troop-pick-scout").onClick?.();
    const { tree, bar } = render();
    expect(byId(tree, "troop-pick-scout")["aria-pressed"]).toBe(true);
    expect([bar.troop, bar.asked]).toEqual(["scout", { text: "1", by: "one" }]);
    expect(field.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(field.select).toHaveBeenCalled();
  });

  const counted = (asked: Asked, id: string): Asked[] => {
    const heard: Asked[] = [];
    const drawn = TroopCount({
      ...{ asked, lang: "fr", max: 52, fieldRef: { current: null } },
      onAsked: (next) => heard.push(next),
    });
    byId(walk(drawn), id).onClick?.();
    return heard;
  };

  it("+1 ajoute une cellule", () => {
    expect(counted({ text: "1", by: "one" }, "count-one")).toEqual([{ text: "2", by: "one" }]);
    expect(counted({ text: "37", by: "typed" }, "count-one")).toEqual([
      { text: "38", by: "typed" },
    ]);
  });

  it("Max remplit le champ", () => {
    expect(counted({ text: "1", by: "one" }, "count-max")).toEqual([{ text: "52", by: "max" }]);
  });

  it("+1 après Max garde l'origine : `birthLotMax` reste compté", () => {
    expect(counted({ text: "52", by: "max" }, "count-one")).toEqual([{ text: "53", by: "max" }]);
  });

  it("montrer les niveaux fermés compte `closedTroops` ; les ranger ne compte rien", () => {
    const touch = (): void => {
      at = 0;
      const drawn = ArmyFolds({
        ...{ state: player({}), old: [], oldOpen: false, children: null },
        lang: "fr",
        onOld: nothing,
        onResearch: nothing,
      });
      byId(walk(drawn), "closed-fold").onClick?.();
    };
    touch();
    expect(pendingGestures(shelf)).toEqual({ closedTroops: 1 });
    touch();
    expect(pendingGestures(shelf)).toEqual({ closedTroops: 1 });
  });
});

describe("l'envoi du formulaire", () => {
  const submit = (state: PlayerState, text: string) => {
    const launched = vi.fn();
    const preventDefault = vi.fn();
    const field = {} as HTMLInputElement;
    vi.stubGlobal("document", { activeElement: null });
    const form = TroopBar({
      ...{ state, lang: "fr" as const, troop: "hunter" as const },
      asked: { text, by: "typed" },
      fieldRef: { current: field },
      onAsked: nothing,
      onLaunch: launched,
      onOpenStore: nothing,
    }) as ReactElement<{ onSubmit: (event: unknown) => void }>;
    form.props.onSubmit({ preventDefault });
    expect(preventDefault).toHaveBeenCalledTimes(1);
    return launched.mock.calls.length;
  };

  it("lance si c'est possible, rien sinon", () => {
    expect(maxTrainable(player({}), "hunter")).toBeGreaterThan(3);
    expect(submit(player({}), "3")).toBe(1);
    expect(submit(player({}), "")).toBe(0);
    expect(submit(player({}, 0), "3")).toBe(0);
  });
});
