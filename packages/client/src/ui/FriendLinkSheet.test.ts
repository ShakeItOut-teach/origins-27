import type { FriendsRequest } from "@o27/data";
import type * as React from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Friends } from "../game/friendDesk";
import type { FriendDesk } from "../game/friendDesk";
import { noteGesture } from "../game/gestures";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import type { Live } from "../game/liveHooks.fixture";
import { allied } from "../game/neighbours.fixture";
import { createPlayedLink } from "../game/playedLink";
import { seasonClosed } from "../game/season-close";
import type { GameStore } from "../game/store";
import { Dialog } from "./Dialog";
import { FriendLinkSheet } from "./FriendLinkSheet";
import { GenesOpen } from "./GenesOpen";
import { HeroFormed } from "./HeroFormed";
import { propsOf, walk } from "./heldHooks.fixture";
import { FriendLink } from "./LazyFriendLink";
import { OnDemand } from "./OnDemand";
import { PlayerSheet } from "./PlayerSheet";
import { QueuedWindows } from "./QueuedWindows";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});
vi.mock("../game/gestures", () => ({ noteGesture: vi.fn() }));
vi.mock("../game/useSettled", () => ({ useSettled: () => () => true }));

const HOST = { name: "Ragophe", portrait: null, hue: 210 };
const state = allied();
const CLOSED = { ...state, now: state.seasonStart + 60 * 24 * 3_600_000 };
let now = state;
let tell = (): void => undefined;
const store = {
  subscribe: (listener: () => void) => {
    tell = listener;
    return () => undefined;
  },
  getState: () => now,
} as unknown as GameStore;
const held = Friends as unknown as { _currentValue: FriendDesk | null };

let covered = false;
let look = (): void => undefined;

beforeEach(() => {
  now = state;
  covered = false;
  vi.mocked(noteGesture).mockClear();
  vi.stubGlobal("document", { body: {}, querySelector: () => (covered ? {} : null) });
  vi.stubGlobal(
    "MutationObserver",
    class {
      constructor(run: () => void) {
        look = run;
      }
      observe = (): void => undefined;
      disconnect = (): void => undefined;
    },
  );
});
afterEach(() => {
  held._currentValue = null;
  vi.unstubAllGlobals();
});

type Shown = ReactElement<Record<string, unknown>>;

function opened(first: unknown, lang: "fr" | "en" = "fr", isHeld = false) {
  let answer = first;
  const asked: FriendsRequest[] = [];
  const onDone = vi.fn();
  const props: ComponentProps<typeof FriendLinkSheet> = {
    ...{ lang, store, code: "K7PM2Q", isHeld, onDone },
    ask: (request) => {
      asked.push(request);
      return answer instanceof Error
        ? Promise.reject(answer)
        : Promise.resolve(
            answer instanceof Response ? answer : Response.json({ status: "done", host: answer }),
          );
    },
  };
  const outer = mountLive(FriendLinkSheet, props);
  let inner: Live<Shown["props"]> | undefined;
  const tree = (): unknown => {
    const sheet = outer.tree() as Shown | null;
    if (sheet === null) return null;
    inner ??= mountLive(sheet.type as (props: Shown["props"]) => unknown, sheet.props);
    inner.set(sheet.props);
    return inner.tree();
  };
  const html = (): string => renderToStaticMarkup(tree() as ReactNode);
  const press = (id: string): void => {
    const found = walk(tree()).find((node) => (node as Shown).props["data-testid"] === id);
    ((found as Shown).props.onClick as () => void)();
  };
  return {
    ...{ asked, onDone, tree, html, press },
    then: (next: unknown) => (answer = next),
    hold: (next: boolean) => {
      outer.set({ ...props, isHeld: next });
    },
  };
}

describe("le lien d'un ami, ouvert par qui joue déjà (ADR 0226, 0227)", () => {
  it("même océan : la fiche de l'ami s'ouvre, comptée une fois, et se ferme pour de bon", async () => {
    const t = opened({ ...HOST, slot: 12 });
    expect(t.tree()).toBeNull();
    await answersIn();
    const sheet = propsOf(t.tree(), PlayerSheet);
    expect(sheet).toMatchObject({ slot: 12, toldName: "Ragophe", state });
    t.tree();
    expect(vi.mocked(noteGesture).mock.calls).toEqual([["friendLinkSheet"]]);
    expect(t.asked).toEqual([{ regarder: "K7PM2Q" }]);
    sheet?.onClose();
    expect(t.onDone).toHaveBeenCalledOnce();
  });

  it.each([
    ["fr", "Joue dans un autre océan."],
    ["en", "Plays in another ocean."],
  ] as const)("autre océan (%s) : son nom, son visage et la phrase", async (lang, text) => {
    const t = opened({ ...HOST, otherOcean: true }, lang);
    await answersIn();
    expect(t.html()).toContain("Ragophe</h2>");
    expect(t.html()).toContain(text);
    expect(t.html()).toContain("player-face");
    expect(vi.mocked(noteGesture).mock.calls).toEqual([["friendLinkOtherOcean"]]);
  });

  it("rien à dire, ou un code inconnu : aucune fenêtre, rien de compté", async () => {
    for (const host of [HOST, null]) {
      const t = opened(host);
      await answersIn();
      expect(t.tree()).toBeNull();
      expect(t.onDone).toHaveBeenCalled();
    }
    expect(noteGesture).not.toHaveBeenCalled();
  });

  it.each([
    ["la base n'a pas répondu", { ...HOST, slot: null }],
    ["le réseau est coupé", new Error("coupure")],
    ["le serveur est en erreur", Response.json({ host: null }, { status: 500 })],
  ])("%s : on le dit, et réessayer ouvre la fiche", async (_, lost) => {
    const t = opened(lost);
    await answersIn();
    expect(t.html()).toContain("Le serveur n’a pas répondu. Réessayez.");
    expect(t.html()).toContain("Réessayer</button>");
    expect(noteGesture).not.toHaveBeenCalled();
    t.then({ ...HOST, slot: 12 });
    t.press("friend-link-retry");
    t.press("friend-link-retry");
    expect(t.html()).toContain("Réessayer…</button>");
    expect(t.asked).toHaveLength(2);
    await answersIn();
    expect(propsOf(t.tree(), PlayerSheet)?.slot).toBe(12);
    expect(vi.mocked(noteGesture).mock.calls).toEqual([["friendLinkSheet"]]);
  });

  it("attend qu'aucune autre fenêtre ne soit ouverte (G-18)", async () => {
    covered = true;
    const t = opened({ ...HOST, slot: 12 });
    await answersIn();
    expect(t.tree()).toBeNull();
    expect(noteGesture).not.toHaveBeenCalled();
    covered = false;
    look();
    expect(propsOf(t.tree(), PlayerSheet)?.slot).toBe(12);
  });

  it("le lien attend aussi ce qui suit le bilan (G-18)", async () => {
    const t = opened({ ...HOST, slot: 12 }, "fr", true);
    await answersIn();
    expect(t.tree()).toBeNull();
    look();
    expect(t.tree()).toBeNull();
    t.hold(false);
    expect(propsOf(t.tree(), PlayerSheet)?.slot).toBe(12);
    t.hold(true);
    expect(propsOf(t.tree(), PlayerSheet)?.slot).toBe(12);
  });

  it("libéré puis retenu dans le même rendu, il ne passe pas devant", async () => {
    covered = true;
    const t = opened({ ...HOST, slot: 12 });
    await answersIn();
    expect(t.tree()).toBeNull();
    covered = false;
    look();
    t.hold(true);
    expect(t.tree()).toBeNull();
  });

  it.each([
    ["même océan", { ...HOST, slot: 12 }],
    ["autre océan", { ...HOST, otherOcean: true }],
    ["panne", new Error("coupure")],
  ])("saison close : le lien d'un ami n'ouvre aucune fenêtre et se finit (%s)", async (_, host) => {
    now = CLOSED;
    expect(seasonClosed(now)).toBe(true);
    const t = opened(host);
    await answersIn();
    expect(t.tree()).toBeNull();
    expect(t.onDone).toHaveBeenCalled();
    expect(t.asked).toEqual([{ regarder: "K7PM2Q" }]);
    expect(noteGesture).not.toHaveBeenCalled();
  });

  it("la saison se ferme fiche ouverte : elle se retire, et le lien est fini", async () => {
    const t = opened({ ...HOST, slot: 12 });
    await answersIn();
    expect(propsOf(t.tree(), PlayerSheet)).not.toBeNull();
    now = CLOSED;
    tell();
    expect(t.tree()).toBeNull();
    expect(t.onDone).toHaveBeenCalled();
  });
});

type Loaded = ComponentProps<typeof OnDemand<ComponentProps<typeof FriendLinkSheet>>>;

function arriving(isHeld = false) {
  const link = createPlayedLink();
  held._currentValue = {
    ...{ store, link, clock: () => 0 },
    ask: () => Promise.reject(new Error("aucun appel attendu")),
  };
  const live = mountLive(FriendLink, { lang: "fr", store, isHeld });
  const part = () => live.tree() as ReactElement<Loaded> | null;
  return { link, part };
}

function broken(props: Loaded) {
  vi.stubGlobal("window", { addEventListener: vi.fn(), removeEventListener: vi.fn() });
  const part: Loaded["part"] = {
    read: () => ({ status: "failed", tries: 1 }),
    subscribe: () => () => undefined,
    start: () => Promise.resolve(),
  };
  const gap = mountLive(OnDemand, { ...props, part }).tree() as Shown;
  const turn = mountLive(gap.type as (all: Shown["props"]) => unknown, gap.props);
  return {
    panne: () => propsOf(turn.tree(), Dialog),
    hold: (isHeld: boolean) => {
      turn.set({ ...gap.props, isHeld });
    },
  };
}

describe("le lien d'un ami, chargé à la demande", () => {
  it("sans lien, rien ne se charge ; le lien fini, tout se retire", () => {
    const { link, part } = arriving();
    expect(part()).toBeNull();
    link.set("K7PM2Q");
    expect(part()?.type).toBe(OnDemand);
    expect(part()?.props.props.code).toBe("K7PM2Q");
    part()?.props.props.onDone();
    expect(part()).toBeNull();
  });

  it("la panne fermée finit le lien : rien ne surgit au retour du réseau", () => {
    const { link, part } = arriving();
    link.set("K7PM2Q");
    const props = part()?.props;
    if (props === undefined) throw new Error("lien absent");
    broken(props).panne()?.close?.onClose();
    expect(link.read()).toBeNull();
    expect(part()).toBeNull();
  });

  it("la panne du morceau attend son tour (G-18)", () => {
    const { link, part } = arriving(true);
    link.set("K7PM2Q");
    const props = part()?.props;
    if (props === undefined) throw new Error("lien absent");
    covered = true;
    const t = broken(props);
    expect(t.panne()).toBeNull();
    t.hold(false);
    expect(t.panne()).toBeNull();
    covered = false;
    look();
    expect(t.panne()?.testId).toBe("on-demand-failed");
  });

  it("dans le jeu, le bilan, l'ami pillard et la fenêtre des gènes passent avant lui", () => {
    const shown = (pending: boolean, announcing: boolean, busy = false) =>
      QueuedWindows({
        ...{ news: { pending, shown: false }, announcing, state, store },
        ...{
          lang: "fr",
          onGo: () => undefined,
          tutorial: { refuseAll: () => undefined, session: { running: null, know: null } },
        },
        arrival: {
          ...{ covered: false, busy },
          welcome: {
            ...{ due: false, refused: false, born: () => undefined },
            ...{ answer: () => undefined, again: () => undefined },
          },
        },
      });
    for (const [pending, announcing, isHeld] of [
      [false, false, false],
      [true, false, true],
      [false, true, true],
    ] as const) {
      expect(propsOf(shown(pending, announcing), FriendLink)?.isHeld).toBe(isHeld);
      expect(propsOf(shown(pending, announcing), HeroFormed)?.isHeld).toBe(isHeld);
      expect(propsOf(shown(pending, announcing), GenesOpen) !== null).toBe(announcing);
    }
    expect(propsOf(shown(false, false, true), FriendLink)?.isHeld).toBe(true);
    expect(propsOf(shown(false, false, true), HeroFormed)?.isHeld).toBe(true);
  });
});
