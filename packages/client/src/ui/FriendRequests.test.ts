import { withCrowd } from "@o27/core";
import type { HumanCard } from "@o27/core";
import { elementTier } from "@o27/data";
import type { FriendsRequest } from "@o27/data";
import type * as React from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AccountTab } from "../game/accountPanels";
import { PAGE_FRESH_MS, sharedFriendsBook } from "../game/friendsBook";
import { humanCard } from "../game/human.fixture";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import { allied } from "../game/neighbours.fixture";
import { createStore } from "../game/store";
import type { Lang } from "../game/text";
import { AccountButton } from "./AccountButton";
import { AccountSheet } from "./AccountSheet";
import { BackLink } from "./BackLink";
import { FriendAction } from "./FriendAction";
import { FriendRequests } from "./FriendRequests";
import { FriendsTab } from "./FriendsTab";
import { PageTabs } from "./PageTabs";
import { propsOf, walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});
const noted = vi.hoisted(() => vi.fn());
vi.mock("../game/gestures", () => ({ noteGesture: noted }));

const from = (...slots: number[]) =>
  slots.map((slot) => ({ name: `Espèce ${String(slot)}`, portrait: null, slot }));
const html = (node: unknown): string => renderToStaticMarkup(node as ReactNode);
const dots = (shown: string): number => shown.match(/wait-dot/g)?.length ?? 0;

const CROWD = [humanCard(12), humanCard(40)];

function stage(
  requests: readonly object[] | null,
  tier = elementTier("friends"),
  cards: readonly HumanCard[] = CROWD,
) {
  let list = requests;
  const asked: FriendsRequest[] = [];
  const ask = (request: FriendsRequest): Promise<Response> => {
    asked.push(request);
    const page = { code: "K7PM2Q", counted: 0, chests: 0, friends: [], news: [], sent: [] };
    if (!("repondre" in request))
      return Promise.resolve(Response.json({ ...page, requests: list }));
    list = [];
    return Promise.resolve(Response.json({ answered: "refused" }));
  };
  const real = createStore({
    ...{ clock: () => 1_000, newSeed: () => 7 },
    storage: { getItem: () => null, setItem: () => undefined },
  });
  const state = { ...withCrowd(allied(), { cards }), tier };
  const store = { ...real, getState: () => state };
  let now = 1_000;
  const book = sharedFriendsBook({ ask, clock: () => now, store });
  const tab = (lang: Lang = "fr") =>
    mountLive(FriendsTab, {
      ...{ lang, hidden: false, book, store, onScene: vi.fn(), onLeave: vi.fn() },
    });
  const icon = mountLive(AccountButton, { store, lang: "fr", onOpen: vi.fn() });
  const sheet = mountLive(AccountSheet, {
    ...{ lang: "fr", tier, community: { friends: ask }, onClose: vi.fn() },
    play: { store, onGo: vi.fn() },
  } as unknown as ComponentProps<typeof AccountSheet>);
  const inside = (lang?: Lang) => tab(lang).tree() as ReactElement<never>;
  const page = (lang?: Lang) => {
    const held = inside(lang);
    return mountLive(held.type as (all: never) => unknown, held.props);
  };
  return {
    ...{ asked, page, inside, store, book },
    later: (ms: number) => (now += ms),
    says: (next: readonly object[] | null) => (list = next),
    icon: () => html(icon.tree()),
    tabDot: () => propsOf(sheet.tree(), PageTabs<AccountTab>)?.tabs[1]?.waiting,
  };
}

type Requests = ComponentProps<typeof FriendRequests>;
const rows = (view: { readonly tree: () => unknown }): Requests => {
  const found = propsOf(view.tree(), FriendRequests);
  if (found === null) throw new Error("demandes absentes");
  return found;
};
const touched = (view: { readonly tree: () => unknown }) => {
  const [request] = rows(view).requests ?? [];
  if (request === undefined) throw new Error("une demande attendue");
  rows(view).onRequest(request);
  const card = walk(view.tree()).find(({ props }) => "friend" in props) as ReactElement<never>;
  return mountLive(card.type as (all: never) => unknown, card.props);
};
const drawn = (view: { readonly tree: () => unknown }): string => html(FriendRequests(rows(view)));

beforeEach(() => {
  noted.mockClear();
  vi.stubGlobal("document", { activeElement: null });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("les demandes reçues, dans l'onglet Amis (ADR 0226)", () => {
  it("aucune demande : aucun titre, aucune ligne", async () => {
    const t = stage([]);
    await t.book.open();
    expect(drawn(t.page())).toBe("");
  });

  it("`null` : elles ne sont pas arrivées, jamais « aucune », et on réessaie", async () => {
    const t = stage(null);
    await t.book.open();
    const view = t.page();
    expect(drawn(view)).toContain("Vos demandes ne sont pas arrivées.");
    expect(drawn(view)).toContain("Réessayer");
    t.says(from(12));
    rows(view).onRetry();
    await answersIn();
    expect(html(t.page().tree())).toContain('data-testid="friend-request-12"');
  });

  it("réessayer les demandes : le bouton attend, puis redit la panne", async () => {
    for (const lang of ["fr", "en"] as const) {
      const t = stage(null);
      await t.book.open();
      const view = t.page(lang);
      await answersIn();
      const before = t.asked.length;
      const [rest, wait] =
        lang === "fr" ? ["Réessayer", "Réessayer…"] : ["Try again", "Try again…"];
      const button = (): string => /<button[^>]*>[^<]*/.exec(drawn(view))?.[0] ?? "";
      expect(button()).toMatch(new RegExp(`aria-disabled="false".*>${rest}$`));
      rows(view).onRetry();
      rows(view).onRetry();
      expect(button()).toMatch(new RegExp(`aria-disabled="true".*>${wait}$`));
      expect(t.asked).toHaveLength(before + 1);
      await answersIn();
      expect(button()).toMatch(new RegExp(`aria-disabled="false".*>${rest}$`));
      expect(drawn(view)).toContain('data-testid="friend-requests-unknown"');
    }
  });

  it("le point jaune : « Ma partie », Amis, la demande ; il s'éteint au toucher, partout", async () => {
    const t = stage(from(12));
    await t.book.open();
    expect(t.icon()).toMatch(/aria-label="Ma partie, 1 en attente"[^]*wait-dot/);
    expect(t.tabDot()).toEqual({ count: 1, tone: "request" });
    const view = t.page();
    expect(drawn(view)).toMatch(/aria-label="Espèce 12, 1 en attente"[^]*wait-dot/);
    const open = touched(view);
    expect(propsOf(open.tree(), FriendAction)?.link.choice.act).toBe("answer");
    expect(noted).toHaveBeenCalledWith("friendRequestSheet");
    expect(dots(t.icon())).toBe(0);
    expect(t.tabDot()?.count).toBe(0);
    propsOf(view.tree(), BackLink)?.onBack();
    expect(drawn(view)).toContain('aria-label="Espèce 12"');
    expect(dots(drawn(view))).toBe(0);
  });

  it("une demande d'un joueur absent de la foule se lit, se répond et éteint son point", async () => {
    const t = stage(from(12), elementTier("friends"), []);
    await t.book.open();
    const view = t.page();
    const open = touched(view);
    const link = () => propsOf(open.tree(), FriendAction)?.link;
    expect(link()?.choice).toMatchObject({ act: "answer", off: false });
    expect([dots(t.icon()), t.tabDot()?.count]).toEqual([0, 0]);
    expect(dots(drawn(t.page()))).toBe(0);
    link()?.move("refuse");
    await answersIn();
    expect(link()?.choice.text).toBe("friends.refused");
  });

  it("touchée longtemps après la lecture, sa fiche reste ouverte, sans relire la page", async () => {
    const t = stage(from(12));
    await t.book.open();
    const view = t.page();
    t.later(PAGE_FRESH_MS);
    const open = touched(view);
    expect(propsOf(open.tree(), FriendAction)?.link.choice.act).toBe("answer");
    expect(t.book.read().status).toBe("ready");
    expect(t.asked).toEqual([{}]);
  });

  it("avant le palier des amis, l'icône n'a pas de point (F-03)", async () => {
    const t = stage(from(12), elementTier("friends") - 1);
    await t.book.open();
    expect(dots(t.icon())).toBe(0);
  });

  it("trois demandes se lisent sur place ; au-delà, deux et une ligne qui ouvre le reste", async () => {
    const three = stage(from(12, 40, 41));
    await three.book.open();
    expect(drawn(three.page()).match(/friend-row"/g)).toHaveLength(3);
    const many = stage(from(12, 40, 41, 42));
    await many.book.open();
    const view = many.page("en");
    const shown = drawn(view);
    expect(shown.match(/friend-row"/g)).toHaveLength(2);
    expect(shown).toContain('aria-label="All requests 4, 2 waiting"');
    rows(view).onAll?.();
    expect(html(view.tree()).match(/friend-row"/g)).toHaveLength(4);
    expect(html(view.tree())).not.toContain("friend-requests-all");
  });

  it("la dernière de la liste traitée, Retour ramène à l'onglet, pas à une liste vide", async () => {
    const t = stage(from(12, 40, 41, 42));
    await t.book.open();
    const view = t.page();
    rows(view).onAll?.();
    const [request] = rows(view).requests ?? [];
    if (request === undefined) throw new Error("une demande attendue");
    rows(view).onRequest(request);
    propsOf(view.tree(), BackLink)?.onBack();
    expect(html(view.tree())).toContain('data-testid="friends-requests"');
    rows(view).onRequest(request);
    await t.book.answer(12, false);
    await answersIn();
    const held = view.tree() as ReactElement;
    expect(html(held)).toContain('data-testid="friends-friend"');
    view.set(t.inside().props);
    propsOf(view.tree(), BackLink)?.onBack();
    expect(html(view.tree())).toContain('data-testid="friends"');
  });
});
