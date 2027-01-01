import { MICRO, createPlayer, maxTrainable, partyOf } from "@o27/core";
import type { Party, PlayerState } from "@o27/core";
import type { Order, OrganelleId } from "@o27/data";
import type * as React from "react";
import { isValidElement } from "react";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LAST_BIRTH_KEY } from "../game/birthMemory";
import { AS_OFFERED, ONE_BIRTH, birthCount } from "../game/centrosomeView";
import type { Asked } from "../game/centrosomeView";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { shortfalls } from "../game/missing";
import type * as Missing from "../game/missing";
import { LAST_SPLICE_KEY } from "../game/spliceMemory";
import { ArmyPicker } from "./ArmyPicker";
import { BirthList, BirthQueue } from "./BirthQueue";
import { CentrosomePanel } from "./CentrosomePanel";
import { ClosedPath } from "./ClosedPath";
import { heldLegend } from "./legend.fixture";
import { LevelPick } from "./LevelPick";
import { LotQueue } from "./LotQueue";
import { TroopRefusal } from "./TroopRefusal";
import { TroopSlider } from "./TroopSlider";
import { TroopStage } from "./TroopStage";
import { TroopTray } from "./TroopTray";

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
  useEffectEvent: (run: unknown) => run,
  useContext: (context: { readonly _currentValue: unknown }) => context._currentValue,
  useLayoutEffect: (run: () => void, needs: readonly unknown[]) => {
    const key = at++;
    const kept = slots[key] as readonly unknown[] | undefined;
    slots[key] = needs;
    if (kept?.every((need, index) => Object.is(need, needs[index])) !== true) run();
  },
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
const nothing = (): undefined => undefined;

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
const stateless = [ArmyPicker, LevelPick, LotQueue] as readonly unknown[];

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

type Way = (id: OrganelleId) => void;

function screen(opened: PlayerState, legend = heldLegend(false), onOpen: Way = nothing) {
  const sent: Order[] = [];
  const field = { focus: vi.fn(), select: vi.fn() };
  const onOrder = (order: Order): undefined => void sent.push(order);
  const render = (state: PlayerState = opened) => {
    at = 0;
    const tree = walk(
      CentrosomePanel({
        ...{ state, lang: "fr" as const, onOrder, notes: null },
        onResearch: nothing,
        ...{ onOpen, onGo: nothing, children: null },
        legend,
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
  vi.stubGlobal("document", { activeElement: null });
});
afterEach(() => {
  countGesturesOn(null);
  vi.unstubAllGlobals();
});

it("Transformer ouvre le Spliceosome sur la troupe choisie", () => {
  const device = memory();
  vi.stubGlobal("window", { localStorage: device });
  const onOpen = vi.fn();
  const { tree } = screen(player({ armored: 3 }), heldLegend(false), onOpen).render();
  const stage = tree.find((node) => node.type === TroopStage)?.props as unknown as Parameters<
    typeof TroopStage
  >[0];
  stage.onSplice?.("armored");
  expect(device.items.get(LAST_SPLICE_KEY)).toBe('"armored"');
  expect(onOpen).toHaveBeenCalledExactlyOnceWith("spliceosome");
  expect(pendingGestures(shelf)).toEqual({ spliceFromNursery: 1 });
});

describe("la dernière cellule fille qu'on a fait naître", () => {
  it("la dernière retenue sur l'appareil est choisie à l'ouverture", () => {
    vi.stubGlobal("window", { localStorage: memory("guardian") });
    const { tree, bar } = screen(player({ toxic: 3 })).render();
    expect(byId(tree, "troop-role-defend")["aria-pressed"]).toBe(true);
    expect(byId(tree, "troop-role-frappe")["aria-pressed"]).toBe(false);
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
    expect(render().bar.asked).toEqual(AS_OFFERED);
  });

  it("refaire la même troupe : un toucher, au nombre proposé, envoyé en clair au moteur", () => {
    vi.stubGlobal("window", { localStorage: memory("guardian") });
    const state = player({});
    const { sent, render } = screen(state);
    const { bar } = render();
    expect(bar.asked).toEqual(AS_OFFERED);
    const count = maxTrainable(state, "guardian");
    bar.onLaunch({ count, by: "offered" });
    expect(sent).toEqual([{ type: "trainTroop", troop: "guardian", count }]);
    expect(pendingGestures(shelf)).toMatchObject({ birthLast: 1, birthOffered: 1 });
  });

  it("« +1 » n'efface pas le nombre qu'on a réglé", () => {
    vi.stubGlobal("window", { localStorage: memory() });
    const { sent, render } = screen(player({}));
    render().bar.onAsked({ count: 20, by: "typed" });
    render().bar.onLaunch(ONE_BIRTH);
    expect(sent.map((order) => ("count" in order ? order.count : null))).toEqual([1]);
    expect(render().bar.asked).toEqual({ count: 20, by: "typed" });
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
  it("une naissance venue d'ailleurs ne change ni les choix, ni la cellule choisie, ni le nombre", () => {
    const { render } = screen(player({ scout: 9 }));
    const tiles = (tree: ReactElement<Anything>[]) =>
      tree.flatMap(({ props }) => props["data-testid"]?.match(/^troop-pick-\w+$/) ?? []);
    byId(render().tree, "troop-role-file").onClick?.();
    const before = render();
    before.bar.onAsked({ count: 37, by: "typed" });
    const after = render(player({ scout: 9, toxic: 1 }));
    expect(tiles(after.tree)).toEqual(tiles(before.tree));
    expect([after.bar.troop, after.bar.asked.count]).toEqual(["scout", 37]);
  });
});

describe("les touchers", () => {
  it("toucher une autre troupe la choisit et propose son plus grand nombre, sans ouvrir le clavier", () => {
    const { field, render } = screen(player({ toxic: 3 }));
    render().bar.onAsked({ count: 37, by: "typed" });
    byId(render().tree, "troop-pick-toxic").onClick?.();
    expect(render().bar.asked.count).toBe(37);
    byId(render().tree, "troop-role-file").onClick?.();
    const { tree, bar } = render();
    expect(byId(tree, "troop-role-file")["aria-pressed"]).toBe(true);
    expect(byId(tree, "troop-pick-scout")["aria-pressed"]).toBe(true);
    expect([bar.troop, bar.asked]).toEqual(["scout", AS_OFFERED]);
    expect(field.focus).not.toHaveBeenCalled();
  });

  it("un niveau fermé touché : le panneau reçoit ce qui l'ouvre", () => {
    const { render } = screen(player({ toxic: 3 }));
    expect(render().bar.closed).toBeNull();
    byId(render().tree, "troop-pick-rotifer").onClick?.();
    expect(render().bar).toMatchObject({ troop: "rotifer", closed: { rank: 3 } });
  });

  it("le chemin d'un niveau fermé mène à la recherche des niveaux", () => {
    const { render } = screen(player({ toxic: 3 }));
    byId(render().tree, "troop-pick-rotifer").onClick?.();
    const research = vi.fn();
    const { closed, state } = render().bar;
    if (closed === null) throw new Error("niveau ouvert");
    const path = ClosedPath({
      ...{ level: closed, now: state.now, lang: "fr", id: "pourquoi" },
      onResearch: research,
    });
    byId(walk(path), "rank-path-3").onClick?.();
    expect(research).toHaveBeenCalledOnce();
  });

  it("la file dépliée prend la place de la troupe ; choisir une troupe la referme", () => {
    const { render } = screen({
      ...player({ toxic: 3 }),
      training: { troop: "toxic", remaining: 4, nextAt: T0 + 9_000 },
    });
    const seen = (type: unknown): boolean => render().tree.some((node) => node.type === type);
    const queue = render().tree.find((node) => node.type === BirthQueue)?.props;
    (queue as unknown as Parameters<typeof BirthQueue>[0]).onOpen(true);
    expect([seen(BirthList), seen(TroopStage)]).toEqual([true, false]);
    byId(render().tree, "troop-pick-hunter").onClick?.();
    expect([seen(BirthList), seen(TroopStage)]).toEqual([false, true]);
  });

  it("glisser ou taper change le nombre demandé, et dit d'où il vient", () => {
    const heard: unknown[] = [];
    const form = TroopTray({
      ...{ state: player({}), lang: "fr" as const, troop: "hunter" as const, asked: ONE_BIRTH },
      ...{ onOpen: nothing, onGo: nothing, onLaunch: nothing },
      ...{ onResearch: nothing, closed: null },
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
    { count: 52, by: "offered" },
    AS_OFFERED,
    { count: 9, by: "slid" },
  ])(
    "un glissement annulé par le défilement rend le nombre d'avant et la façon dont il avait été choisi",
    (before) => {
      const page = screen(player({}));
      const slider = () =>
        walk(TroopTray(page.render().bar)).find((node) => node.type === TroopSlider)
          ?.props as unknown as Parameters<typeof TroopSlider>[0];
      const slide = (value: number, by: "slid" | "undone"): void => {
        slider().onValue(value, by);
      };
      page.render().bar.onAsked(before);
      const { bar } = page.render();
      const shown = birthCount(bar.state, bar.troop, before);
      slider().onHold?.();
      slide(shown, "undone");
      expect(page.render().bar.asked).toEqual(before);
      slide(20, "slid");
      slide(24, "slid");
      expect(page.render().bar.asked).toEqual({ count: 24, by: "slid" });
      slide(shown, "undone");
      expect(page.render().bar.asked).toEqual(before);
    },
  );

  it("un glissement annulé rend le nombre proposé, même si les réserves ont changé pendant le geste", () => {
    const page = screen(player({}));
    const richer = player({}, 120_000);
    const slider = (state?: PlayerState) =>
      walk(TroopTray(page.render(state).bar)).find((node) => node.type === TroopSlider)
        ?.props as unknown as Parameters<typeof TroopSlider>[0];
    const touched = slider();
    touched.onHold?.();
    slider(richer).onValue(24, "slid");
    slider(richer).onValue(touched.value, "undone");
    expect(page.render(richer).bar.asked).toEqual(AS_OFFERED);
    slider(richer).onHold?.();
    slider(richer).onValue(24, "slid");
    slider(richer).onHold?.();
    slider(richer).onValue(31, "slid");
    slider(richer).onValue(24, "undone");
    expect(page.render(richer).bar.asked).toEqual({ count: 24, by: "slid" });
  });

  it("le nombre proposé change pendant que le champ est touché : il reste tout sélectionné", () => {
    const { field, render } = screen(player({}));
    render();
    vi.stubGlobal("document", { activeElement: field });
    const richer = player({}, 120_000);
    render(richer);
    expect(field.select).toHaveBeenCalledOnce();
    render(richer).bar.onAsked({ count: 3, by: "typed" });
    for (const amount of [120_000, 140_000]) render(player({}, amount));
    expect(field.select).toHaveBeenCalledOnce();
  });

  it("déplier la file est compté, la replier non (C-17)", () => {
    const training = { troop: "toxic", remaining: 4, nextAt: T0 + 9_000 } as const;
    const state = { ...player({ toxic: 3 }), training };
    const touch = (open: boolean): void => {
      const queue = BirthQueue({ state, lang: "fr", open, onOpen: nothing, onOrder: nothing });
      byId(walk(queue), "births-line").onClick?.();
    };
    touch(false);
    expect(pendingGestures(shelf)).toEqual({ birthsOpen: 1 });
    touch(true);
    expect(pendingGestures(shelf)).toEqual({ birthsOpen: 1 });
  });

  it("la file vidée se referme : la naissance suivante garde la troupe", () => {
    const training = { troop: "toxic", remaining: 4, nextAt: T0 + 9_000 } as const;
    const { render } = screen({ ...player({ toxic: 3 }), training });
    const queue = render().tree.find((node) => node.type === BirthQueue)?.props;
    (queue as unknown as Parameters<typeof BirthQueue>[0]).onOpen(true);
    expect(render().tree.some((node) => node.type === BirthList)).toBe(true);
    render(player({ toxic: 7 }));
    const { tree } = render();
    expect(tree.some((node) => node.type === BirthList)).toBe(false);
    expect(tree.some((node) => node.type === TroopStage)).toBe(true);
  });

  it("lancer depuis l'aide la referme : la file et « Annuler » se voient", () => {
    const toggle = vi.fn();
    const helped = screen(player({ toxic: 3 }), heldLegend(true, toggle));
    helped.render().bar.onLaunch(ONE_BIRTH);
    expect(toggle).toHaveBeenCalledOnce();
    slots.length = 0;
    const shut = screen(player({ toxic: 3 }), heldLegend(false, toggle));
    shut.render().bar.onLaunch(ONE_BIRTH);
    expect(toggle).toHaveBeenCalledOnce();
  });

  it("glisser le nombre ne redessine ni les choix ni la file (F-16)", () => {
    const { render } = screen(player({ toxic: 3, hunter: 2 }));
    const still = () => {
      const { tree } = render();
      return [ArmyPicker, BirthQueue].map((type) => tree.find((node) => node.type === type));
    };
    const before = still();
    render().bar.onAsked({ count: 12, by: "slid" });
    const after = still();
    for (const [index, node] of after.entries()) {
      expect(node).toBeDefined();
      expect(node).toBe(before[index]);
    }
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
      ...{ onOpen: nothing, onGo: nothing, onResearch: nothing, closed: null },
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

  it("« +1 », deux touchers font deux ordres (ADR 0096)", () => {
    const { sent, render } = screen(player({ toxic: 3 }));
    for (let touch = 0; touch < 2; touch++)
      byId(walk(TroopTray(render().bar)), "troop-one-toxic").onClick?.();
    expect(sent).toEqual([1, 1].map((count) => ({ type: "trainTroop", troop: "toxic", count })));
    expect(pendingGestures(shelf)).toMatchObject({ birthOne: 2 });
  });
});
