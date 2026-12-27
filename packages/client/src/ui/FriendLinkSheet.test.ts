import type { FriendsRequest } from "@o27/data";
import type * as React from "react";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { noteGesture } from "../game/gestures";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import type { Live } from "../game/liveHooks.fixture";
import { allied } from "../game/neighbours.fixture";
import { createPlayedLink } from "../game/playedLink";
import type { GameStore } from "../game/store";
import { FriendLinkSheet } from "./FriendLinkSheet";
import { propsOf, walk } from "./heldHooks.fixture";
import { FriendLink } from "./LazyFriendLink";
import { OnDemand } from "./OnDemand";
import { PlayerSheet } from "./PlayerSheet";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});
vi.mock("../game/gestures", () => ({ noteGesture: vi.fn() }));
vi.mock("../game/useSettled", () => ({ useSettled: () => () => true }));

const HOST = { name: "Ragophe", portrait: null, hue: 210 };
const state = allied();
const store = { subscribe: () => () => undefined, getState: () => state } as unknown as GameStore;

let covered = false;
let look = (): void => undefined;

beforeEach(() => {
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
  vi.unstubAllGlobals();
});

type Shown = ReactElement<Record<string, unknown>>;

function opened(first: unknown, lang: "fr" | "en" = "fr") {
  let answer = first;
  const asked: FriendsRequest[] = [];
  const onDone = vi.fn();
  const outer = mountLive(FriendLinkSheet, {
    ...{ lang, store, code: "K7PM2Q", onDone },
    ask: (request) => {
      asked.push(request);
      return answer instanceof Error
        ? Promise.reject(answer)
        : Promise.resolve(
            answer instanceof Response ? answer : Response.json({ status: "done", host: answer }),
          );
    },
  });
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
  return { asked, onDone, tree, html, press, then: (next: unknown) => (answer = next) };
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

  it("sans lien, rien ne se charge ; le lien fini, tout se retire", () => {
    const link = createPlayedLink();
    const ask = () => Promise.reject(new Error("aucun appel attendu"));
    const live = mountLive(FriendLink, { lang: "fr", desk: { store, link, ask, clock: () => 0 } });
    expect(live.tree()).toBeNull();
    link.set("K7PM2Q");
    const part = live.tree() as ReactElement<{ props: { code: string; onDone: () => void } }>;
    expect(part.type).toBe(OnDemand);
    expect(part.props.props.code).toBe("K7PM2Q");
    part.props.props.onDone();
    expect(live.tree()).toBeNull();
  });
});
