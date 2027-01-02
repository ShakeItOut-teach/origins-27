import { applyOrder, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Order, OrganelleId } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ringSlots } from "../game/cellSlots";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { mountLive } from "../game/liveHooks.fixture";
import { neverRefused } from "../game/orderQueue";
import type { ListenRefusals } from "../game/orderQueue";
import { OrderRefusals } from "../game/orderRefusals";
import { HOLD_MS } from "../game/pressHold";
import { SLIDE_LOOK_DEFAULT } from "../game/slideLook";
import { BoostTools } from "./BoostTools";
import { propsOf, walk } from "./heldHooks.fixture";
import { SlideFinish } from "./SlideFinish";
import { SlideLayer } from "./SlideLayer";
import type { SlideLayerProps } from "./SlideLayer";
import { SlideOrganelle } from "./SlideOrganelle";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const NOW = Date.UTC(2027, 0, 2, 9, 0);
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const noop = (): void => undefined;

function working(left: number, boostMs: number, organelle: OrganelleId = "vacuole"): PlayerState {
  const base = createPlayer(7, NOW - 86_400_000, NOW);
  return {
    ...base,
    tier: BALANCE.boost.tier,
    boostMs,
    organelles: { ...base.organelles, mitochondrion: 3, vacuole: 6, nucleus: 4 },
    construction: {
      ...{ organelle, toLevel: 7, endsAt: NOW + left, durationMs: left },
      helped: false,
    },
  };
}

const props = (state: PlayerState, more: Partial<SlideLayerProps> = {}): SlideLayerProps => ({
  ...{ state, lang: "fr", shown: true, slots: ringSlots(state) },
  ...{ look: SLIDE_LOOK_DEFAULT, onLook: noop, movable: true },
  ...{ choosing: false, picked: null, aimed: null },
  ...{ onPick: noop, onChoose: noop, onLift: noop, onHold: noop },
  ...{ onOrder: () => true, onOpen: noop },
  ...more,
});
const drawn = (state: PlayerState, more: Partial<SlideLayerProps> = {}): string =>
  renderToStaticMarkup(createElement(SlideLayer, props(state, more)));
const buttonOf = (html: string): string =>
  /<button[^>]*data-testid="slide-finish"[\s\S]*?<\/button>/.exec(html)?.[0] ?? "";

describe("« Finir » sur la lame (ADR 0290)", () => {
  it("un chantier que les accélérateurs finissent : le bouton dit « Finir » et le temps qui reste, à la place du minuteur", () => {
    const html = drawn(working(35 * MINUTE, 2 * HOUR));
    const button = buttonOf(html);
    expect(button).toContain('data-icon="boost"');
    expect(button).toContain('Finir<span class="slide-finish-left">35 min</span>');
    expect(button).toContain('aria-label="Finir le chantier, 2 en réserve"');
    expect(html).not.toContain('data-testid="slot-timer"');
    expect(html).toContain("fini dans 35 min");
  });

  it("en anglais", () => {
    const html = drawn(working(35 * MINUTE, 2 * HOUR), { lang: "en" });
    expect(buttonOf(html)).toContain('Finish<span class="slide-finish-left">35 min</span>');
  });

  it.each([
    ["sans accélérateur", working(35 * MINUTE, 0), {}],
    ["une réserve trop courte pour finir", working(5 * HOUR, HOUR), {}],
    ["les couleurs se choisissent", working(35 * MINUTE, 2 * HOUR), { choosing: true }],
  ])("%s : la durée seule, aucun bouton, même éteint", (_, state, more) => {
    const html = drawn(state, more);
    expect(html).not.toContain("slide-finish");
    expect(html.match(/data-testid="slot-timer"/g)).toHaveLength(1);
  });

  it("aucun chantier : ni minuteur, ni bouton", () => {
    const html = drawn({ ...working(HOUR, 2 * HOUR), construction: null });
    expect(html).not.toMatch(/slide-finish|slot-timer/);
  });

  it("le Noyau en chantier a le sien", () => {
    expect(buttonOf(drawn(working(35 * MINUTE, 2 * HOUR, "nucleus")))).toContain("35 min");
  });
});

type Pressed = ReactElement<{
  readonly "data-testid"?: string;
  readonly onClick: (event: { readonly timeStamp: number }) => void;
}>;
const pressed = (tree: unknown, id: string): Pressed | undefined =>
  (walk(tree) as Pressed[]).find((one) => one.props["data-testid"] === id);

const held = OrderRefusals as unknown as { _currentValue: ListenRefusals };

describe("toucher « Finir » sur la lame", () => {
  const items = new Map<string, string>();
  const shelf = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };

  afterEach(() => {
    countGesturesOn(null);
    items.clear();
    held._currentValue = neverRefused;
  });

  function finishing(first: PlayerState, accepts = true) {
    const sent: Order[] = [];
    const opened: OrganelleId[] = [];
    const layer = mountLive(
      SlideLayer,
      props(first, {
        onOrder: (order) => {
          sent.push(order);
          return accepts;
        },
        onOpen: (id) => opened.push(id),
      }),
    );
    const part = walk(layer.tree()).find((one) => one.type === SlideFinish);
    if (part === undefined) throw new Error("pas de bouton pour finir");
    const shownAt = performance.now();
    const button = mountLive(SlideFinish, part.props as Parameters<typeof SlideFinish>[0]);
    return {
      ...{ sent, opened },
      touch: (after: number) => {
        pressed(button.tree(), "slide-finish")?.props.onClick({ timeStamp: shownAt + after });
      },
    };
  }

  it("envoie le même ordre que la fiche, qui finit le chantier et dépense les mêmes accélérateurs", () => {
    const state = working(35 * MINUTE, 2 * HOUR);
    const plate = finishing(state);
    plate.touch(1000);
    const fromSheet: Order[] = [];
    const tools = mountLive(BoostTools, {
      ...{ state, lang: "fr", target: "construction" },
      onOrder: (order: Order) => {
        fromSheet.push(order);
        return true;
      },
    });
    const whole = walk(tools.tree()).filter((one) => one.type === "button") as Pressed[];
    whole.at(-1)?.props.onClick({ timeStamp: 1000 });
    expect(plate.sent).toHaveLength(1);
    expect(plate.sent).toEqual(fromSheet);
    const [order] = plate.sent;
    if (order === undefined) throw new Error("aucun ordre");
    const step = applyOrder(state, order, NOW);
    if (!step.ok) throw new Error("ordre refusé");
    expect(step.state.construction).toBeNull();
    expect(step.state.organelles.vacuole).toBe(7);
    expect(step.state.boostMs).toBeLessThan(state.boostMs);
  });

  it("le second toucher d'un double toucher sur « Améliorer » ne finit pas le chantier qui vient d'apparaître", () => {
    const plate = finishing(working(35 * MINUTE, 2 * HOUR));
    plate.touch(100);
    expect(plate.sent).toEqual([]);
    plate.touch(600);
    expect(plate.sent).toHaveLength(1);
  });

  it("deux touchers serrés ne finissent qu'une fois", () => {
    const plate = finishing(working(35 * MINUTE, 2 * HOUR));
    plate.touch(1000);
    plate.touch(1100);
    expect(plate.sent).toHaveLength(1);
  });

  it("le geste se compte, sauf si l'ordre n'est pas parti", () => {
    countGesturesOn(shelf);
    finishing(working(35 * MINUTE, 2 * HOUR), false).touch(1000);
    expect(JSON.stringify(pendingGestures(shelf))).not.toContain("slideFinish");
    finishing(working(35 * MINUTE, 2 * HOUR)).touch(1000);
    expect(JSON.stringify(pendingGestures(shelf))).toContain("slideFinish");
  });

  it("pendant qu'on tient ou qu'on glisse l'organite, le minuteur revient et suit l'organite", () => {
    vi.useFakeTimers();
    vi.stubGlobal("window", globalThis);
    const layer = mountLive(SlideLayer, props(working(35 * MINUTE, 2 * HOUR)));
    const choice = () => propsOf(layer.tree(), SlideFinish)?.choice;
    const vacuole = () =>
      walk(layer.tree())
        .filter((one) => one.type === SlideOrganelle)
        .map((one) => one.props as Parameters<typeof SlideOrganelle>[0])
        .find(({ marked }) => marked.slot.id === "vacuole");
    const finger = (clientX: number) => ({
      ...{ button: 0, pointerId: 1, clientX, clientY: 100 },
      currentTarget: { setPointerCapture: noop },
    });
    expect(choice()).not.toBeNull();
    expect(vacuole()?.seat).toBeNull();
    vacuole()?.handlers.onPointerDown(finger(100));
    vi.advanceTimersByTime(HOLD_MS);
    vacuole()?.handlers.onPointerMove(finger(160));
    expect(vacuole()?.drag).not.toBeNull();
    expect(choice()).toBeNull();
    expect(vacuole()?.seat).not.toBeNull();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("refusé par le serveur, la fiche de l'organite s'ouvre et garde le refus à dire", () => {
    const listeners: (() => boolean | undefined)[] = [];
    held._currentValue = (_, listener) => {
      listeners.push(() => listener({ type: "useBoost", target: "construction" } as never, null));
      return noop;
    };
    const plate = finishing(working(35 * MINUTE, 2 * HOUR));
    const refuse = () => listeners.map((tell) => tell());
    expect(refuse()).not.toContain(true);
    expect(plate.opened).toEqual([]);
    plate.touch(1000);
    expect(refuse()).not.toContain(true);
    expect(plate.opened).toEqual(["vacuole"]);
    refuse();
    expect(plate.opened).toEqual(["vacuole"]);
  });
});
