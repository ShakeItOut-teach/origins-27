import { MICRO, createPlayer, maxTrainable, partyOf } from "@o27/core";
import type { Party, PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import type * as React from "react";
import { isValidElement } from "react";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LAST_BIRTH_KEY } from "../game/birthMemory";
import { ONE_BIRTH } from "../game/centrosomeView";
import type { Asked } from "../game/centrosomeView";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { shortfalls } from "../game/missing";
import type * as Missing from "../game/missing";
import { ArmyFolds } from "./ArmyFolds";
import { BirthQueue } from "./BirthQueue";
import { CentrosomePanel } from "./CentrosomePanel";
import { TroopLine } from "./TroopLine";
import { TroopRefusal } from "./TroopRefusal";
import { TroopSlider } from "./TroopSlider";
import { TroopSummary } from "./TroopSummary";
import { TroopTile } from "./TroopTile";
import { TroopTiles } from "./TroopTiles";
import { TroopTray } from "./TroopTray";
import { UpgradeLine } from "./UpgradeLine";

const phone = vi.hoisted(() => ({ keyboard: 0 }));
vi.mock("../game/useKeyboardRoom", () => ({ useKeyboardRoom: () => phone.keyboard }));

vi.mock("../game/missing", async (original) => {
  const real = await original<typeof Missing>();
  return { ...real, shortfalls: vi.fn(real.shortfalls) };
});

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
  useMemo: (make: () => unknown, needs: readonly unknown[]) => {
    const key = at++;
    const kept = slots[key] as
      { readonly made: unknown; readonly needs: readonly unknown[] } | undefined;
    if (kept?.needs.every((need, index) => Object.is(need, needs[index])) === true)
      return kept.made;
    const made = make();
    slots[key] = { made, needs };
    return made;
  },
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
const stateless = [TroopTiles, TroopTile, TroopLine] as readonly unknown[];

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
  const onOrder = (order: Order): void => void sent.push(order);
  const render = (state: PlayerState = opened) => {
    at = 0;
    const tree = walk(
      CentrosomePanel({
        ...{ state, lang: "fr" as const, onOrder },
        onResearch: nothing,
        ...{ onOpen: nothing, onGo: nothing, offer: null, children: null },
        legend: {
          ...{ open: false, id: "aide", button: { current: null }, panel: { current: null } },
          toggle: nothing,
        },
      }),
    );
    const bar = tree.find((node) => node.type === TroopTray)?.props as unknown as Parameters<
      typeof TroopTray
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
    render().bar.onAsked({ count: 20, by: "typed" });
    expect(render().bar.asked.count).toBe(20);
    render().bar.onLaunch({ count: 20, by: "typed" });
    expect(device.items.get(LAST_BIRTH_KEY)).toBe('"toxic"');
    expect(sent).toEqual([{ type: "trainTroop", troop: "toxic", count: 20 }]);
    expect(render().bar.asked).toEqual({ count: 1, by: "one" });
  });

  it("une naissance sur la cellule retenue compte `birthLast` ; après un toucher de case, non", () => {
    vi.stubGlobal("window", { localStorage: memory("guardian") });
    const one = screen(player({ toxic: 3 }));
    one.render().bar.onLaunch(ONE_BIRTH);
    expect(pendingGestures(shelf)).toMatchObject({ birthLast: 1 });
    byId(one.render().tree, "troop-pick-guardian").onClick?.();
    one.render().bar.onLaunch(ONE_BIRTH);
    expect(pendingGestures(shelf)).toMatchObject({ birthLast: 1 });
  });

  it("rien de retenu : aucune naissance ne compte `birthLast`", () => {
    vi.stubGlobal("window", { localStorage: memory() });
    screen(player({ toxic: 3 }))
      .render()
      .bar.onLaunch(ONE_BIRTH);
    expect(pendingGestures(shelf)).not.toHaveProperty("birthLast");
  });
});

describe("écran ouvert", () => {
  it("une naissance venue d'ailleurs ne change ni les cases, ni la cellule choisie, ni le nombre", () => {
    const { render } = screen(player({ scout: 9 }));
    const tiles = (tree: ReactElement<Anything>[]) =>
      tree.flatMap(({ props }) => props["data-testid"]?.match(/^troop-pick-\w+$/) ?? []);
    const before = render();
    before.bar.onAsked({ count: 37, by: "typed" });
    const after = render(player({ scout: 9, toxic: 1 }));
    expect(tiles(after.tree)).toEqual(tiles(before.tree));
    expect([after.bar.troop, after.bar.asked.count]).toEqual(["scout", 37]);
  });
});

describe("les touchers", () => {
  it("toucher une autre case la choisit et remet le nombre à 1, sans ouvrir le clavier", () => {
    const { field, render } = screen(player({ toxic: 3 }));
    render().bar.onAsked({ count: 37, by: "typed" });
    byId(render().tree, "troop-pick-toxic").onClick?.();
    expect(render().bar.asked.count).toBe(37);
    byId(render().tree, "troop-pick-scout").onClick?.();
    const { tree, bar } = render();
    expect(byId(tree, "troop-pick-scout")["aria-pressed"]).toBe(true);
    expect([bar.troop, bar.asked]).toEqual(["scout", { count: 1, by: "one" }]);
    expect(field.focus).not.toHaveBeenCalled();
  });

  it("glisser ou taper change le nombre demandé, et dit d'où il vient", () => {
    const heard: unknown[] = [];
    const form = TroopTray({
      ...{ state: player({}), lang: "fr" as const, troop: "hunter" as const, asked: ONE_BIRTH },
      ...{ onOpen: nothing, onGo: nothing, onLaunch: nothing, alive: "still" as const },
      fieldRef: { current: null },
      onAsked: (next) => heard.push(next),
    });
    const slider = walk(form).find((node) => node.type === TroopSlider)
      ?.props as unknown as Parameters<typeof TroopSlider>[0];
    slider.onValue(12, "slid");
    slider.onValue(20, "typed");
    expect(heard).toEqual([
      { count: 12, by: "slid" },
      { count: 20, by: "typed" },
    ]);
  });

  it.each<Asked>([
    ONE_BIRTH,
    { count: 37, by: "typed" },
    { count: 52, by: "max" },
    { count: 9, by: "slid" },
  ])(
    "un glissement annulé par le défilement rend le nombre d'avant et la façon dont il avait été choisi",
    (before) => {
      const page = screen(player({}));
      const slide = (value: number, by: "slid" | "undone"): void => {
        const { bar } = page.render();
        const slider = walk(TroopTray(bar)).find((node) => node.type === TroopSlider)?.props;
        (slider as unknown as Parameters<typeof TroopSlider>[0]).onValue(value, by);
      };
      page.render().bar.onAsked(before);
      slide(before.count, "undone");
      expect(page.render().bar.asked).toEqual(before);
      slide(20, "slid");
      slide(24, "slid");
      expect(page.render().bar.asked).toEqual({ count: 24, by: "slid" });
      slide(before.count, "undone");
      expect(page.render().bar.asked).toEqual(before);
    },
  );

  it("la faim en tête suit le nombre demandé (ADR 0163)", () => {
    const { render } = screen(player({ toxic: 3 }));
    const hunger = (): string => {
      const head = render().tree.find((node) => node.type === TroopSummary)?.props;
      return (head as unknown as Parameters<typeof TroopSummary>[0]).hunger?.text ?? "";
    };
    const one = hunger();
    expect(one).toContain("/\u00A0h");
    render().bar.onAsked({ count: 40, by: "slid" });
    expect(hunger()).not.toBe(one);
  });

  it("une ancienne choisie, son repli refermé : elle nage encore dans le panneau (ADR 0107)", () => {
    const { render } = screen({ ...player({ conodont: 2, hunter: 4 }), troopRank: 5 });
    const folds = () => {
      const drawn = render().tree.find((node) => node.type === ArmyFolds)?.props;
      return drawn as unknown as Parameters<typeof ArmyFolds>[0];
    };
    expect(folds().old).toContain("hunter");
    folds().onOld(true);
    byId(render().tree, "troop-pick-hunter").onClick?.();
    expect(render().bar).toMatchObject({ troop: "hunter", alive: "swim" });
    folds().onOld(false);
    expect(render().bar).toMatchObject({ troop: "hunter", alive: "swim" });
  });

  it("glisser le nombre ne redessine ni la planche ni la file (F-16)", () => {
    const { render } = screen(player({ toxic: 3, hunter: 2 }));
    const still = () => {
      const { tree } = render();
      const one = (type: unknown) => tree.find((node) => node.type === type);
      return { tiles: one(TroopTiles), queue: one(BirthQueue), head: one(TroopSummary) };
    };
    const before = still();
    render().bar.onAsked({ count: 12, by: "slid" });
    const after = still();
    expect(after.head?.props).not.toEqual(before.head?.props);
    expect(after.tiles).toBeDefined();
    expect(after.tiles).toBe(before.tiles);
    expect(after.queue).toBeDefined();
    expect(after.queue).toBe(before.queue);
  });

  it("améliorer, le Noyau trop bas : mène à la fiche du Noyau", () => {
    const base = player({});
    const opened = vi.fn();
    const line = UpgradeLine({
      state: { ...base, organelles: { ...base.organelles, nursery: 9, nucleus: 9 } },
      ...{ lang: "fr" as const, onOpen: opened, children: null },
    });
    byId(walk(line), "upgrade-nucleus").onClick?.();
    expect(opened).toHaveBeenCalledWith("nucleus");
  });

  const refused = (state: PlayerState, cost: Partial<PlayerState["resources"]>) => {
    const went = vi.fn();
    const opened = vi.fn();
    const drawn = (lang: "fr" | "en"): ReactElement =>
      TroopRefusal({
        ...{ state, lang, id: "pourquoi", full: false, onOpen: opened, onGo: went },
        cost: { sugar: 0, bricks: 0, proteins: 0, ...cost },
      });
    const text = (lang: "fr" | "en"): string =>
      renderToStaticMarkup(drawn(lang)).replace(/<[^>]*>/g, "|");
    const touch = (path: string): void => {
      byId(walk(drawn("fr")), `birth-path-${path}`).onClick?.();
    };
    return { went, opened, text, touch };
  };
  const MAP = { tab: "map", rubric: "chart" };
  const queued = {
    buildQueue: [{ organelle: "ribosome", toLevel: 1, paid: player({}).resources }],
  } as const;

  it("il manque des protéines : « Chasser une proie » mène à la carte (G-38)", () => {
    const { went, text, touch } = refused(player({}, 0), { proteins: 5 * MICRO });
    touch("hunt");
    expect(went).toHaveBeenCalledWith(MAP);
    expect(text("fr")).toContain("|Chasser une proie|");
  });

  it("en anglais, le lien de la chasse est un verbe (G-14)", () => {
    expect(refused(player({}, 0), { proteins: 5 * MICRO }).text("en")).toContain("|Hunt prey|");
  });

  it("les cellules filles mangent toute la production : le lien mène à la carte (G-38)", () => {
    const { went, text, touch } = refused(player({ hunter: 5000 }, 0), { sugar: 50 * MICRO });
    touch("eaten");
    expect(went).toHaveBeenCalledWith(MAP);
    expect(text("fr")).toContain("|Récolter sur la carte|");
    expect(text("en")).toContain("|Harvest on the map|");
  });

  it("rien n'en produit encore, l'organite attend dans la file : le lien mène à la carte (G-38)", () => {
    const { went, touch } = refused({ ...player({}, 0), ...queued }, { bricks: 20 * MICRO });
    touch("idle");
    expect(went).toHaveBeenCalledWith(MAP);
  });

  it("rien ne produit la ressource : le bouton dit de construire l'organite et ouvre sa fiche", () => {
    const { opened, text, touch } = refused(player({}, 0), { bricks: 20 * MICRO });
    touch("build");
    expect(opened).toHaveBeenCalledWith("ribosome");
    expect(text("fr")).toMatch(/\|Construire\u00A0: Réticulum lisse\|/);
    expect(text("en")).toMatch(/\|Build: Smooth/);
  });

  it("un prix plus grand que la réserve : le bouton ouvre la Vacuole, écrite sans changer sa casse", () => {
    const { opened, text, touch } = refused(player({}, 0), { sugar: 1e9 * MICRO });
    touch("store");
    expect(opened).toHaveBeenCalledWith("vacuole");
    expect(text("fr")).toContain("votre Vacuole.");
  });

  it("un refus ne calcule ce qui manque qu'une fois (F-16)", () => {
    const { text } = refused(player({}, 0), { sugar: 50 * MICRO });
    vi.mocked(shortfalls).mockClear();
    text("fr");
    expect(shortfalls).toHaveBeenCalledOnce();
  });

  it("déplier « Améliorer » compte `upgradeShown` ; le replier ne compte rien", () => {
    const base = player({});
    const touch = (): void => {
      at = 0;
      const drawn = UpgradeLine({
        state: { ...base, organelles: { ...base.organelles, nursery: 9, nucleus: 20 } },
        ...{ lang: "fr" as const, onOpen: nothing, children: null },
      });
      byId(walk(drawn), "upgrade-fold").onClick?.();
    };
    touch();
    expect(pendingGestures(shelf)).toEqual({ upgradeShown: 1 });
    touch();
    expect(pendingGestures(shelf)).toEqual({ upgradeShown: 1 });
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
  const submit = (state: PlayerState, count: number) => {
    const launched = vi.fn();
    const preventDefault = vi.fn();
    const field = {} as HTMLInputElement;
    vi.stubGlobal("document", { activeElement: null });
    const form = TroopTray({
      ...{ state, lang: "fr" as const, troop: "hunter" as const },
      asked: { count, by: "typed" },
      fieldRef: { current: field },
      onAsked: nothing,
      onLaunch: launched,
      ...{ onOpen: nothing, onGo: nothing, alive: "still" as const },
    }) as ReactElement<{ onSubmit: (event: unknown) => void }>;
    form.props.onSubmit({ preventDefault });
    expect(preventDefault).toHaveBeenCalledTimes(1);
    return launched.mock.calls;
  };

  it("lance si c'est possible, rien sinon", () => {
    expect(maxTrainable(player({}), "hunter")).toBeGreaterThan(3);
    expect(submit(player({}), 3)).toEqual([[{ count: 3, by: "typed" }]]);
    expect(submit(player({}, 0), 3)).toEqual([]);
  });

  const sendTwice = (count: number): Order[] => {
    vi.stubGlobal("document", { activeElement: null });
    const { sent, render } = screen(player({ toxic: 3 }));
    const press = (timeStamp: number): void => {
      const { bar } = render();
      const form = TroopTray(bar) as ReactElement<{ onSubmit: (event: unknown) => void }>;
      form.props.onSubmit({ preventDefault: nothing, timeStamp });
    };
    render().bar.onAsked({ count, by: "typed" });
    press(1000);
    press(1150);
    return sent;
  };

  it("le contour du panneau ne se tait que si le clavier de l'écran était ouvert à l'envoi (F-11)", () => {
    vi.stubGlobal("document", { activeElement: null });
    const { render } = screen(player({ toxic: 3 }));
    const quietAfter = (keyboard: number, timeStamp: number): unknown => {
      type Form = ReactElement<{ onSubmit: (event: unknown) => void; "data-quiet"?: string }>;
      const draw = (): Form => TroopTray(render().bar) as Form;
      phone.keyboard = keyboard;
      draw().props.onSubmit({ preventDefault: nothing, timeStamp });
      return draw().props["data-quiet"];
    };
    expect(quietAfter(0, 1000)).toBeUndefined();
    expect(quietAfter(253, 2000)).toBe("");
    expect(quietAfter(0, 3000)).toBeUndefined();
  });

  it("un double toucher sur un lot n'envoie qu'un ordre", () => {
    expect(sendTwice(30)).toEqual([{ type: "trainTroop", troop: "toxic", count: 30 }]);
  });

  it("une par une, deux touchers font deux ordres (ADR 0096)", () => {
    expect(sendTwice(1)).toHaveLength(2);
  });
});
