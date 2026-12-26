import type { PlayerState } from "@o27/core";
import { FRIENDS, elementTier } from "@o27/data";
import type { FriendsRequest } from "@o27/data";
import type { FriendRead } from "@o27/data/friends-page";
import type * as React from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFriendsBook } from "../game/friendsBook";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import { createStore } from "../game/store";
import { UNLOCKS } from "@o27/data";
import { EndFriendship } from "./EndFriendship";
import { FriendList } from "./FriendList";
import { FriendPlaces, friendsLegend, harvestsToCount } from "./FriendPlaces";
import { FriendQr } from "./FriendQr";
import { FriendShare } from "./FriendShare";
import { FriendsTab } from "./FriendsTab";
import { propsOf, walk } from "./heldHooks.fixture";
import { PlayerCard } from "./PlayerCard";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});
const noted = vi.hoisted(() => vi.fn());
vi.mock("../game/gestures", () => ({ noteGesture: noted }));

const CODE = "K7PM2Q";
const friend = (id: number, counted?: boolean, more: Partial<FriendRead> = {}): FriendRead => ({
  id,
  name: `Ami ${String(id)}`,
  portrait: null,
  slot: 40 + id,
  ...(counted === undefined ? {} : { counted }),
  ...more,
});
const page = (more: Readonly<Record<string, unknown>> = {}) => ({
  status: "done",
  code: CODE,
  counted: 0,
  paid: 0,
  chests: 0,
  friends: [],
  news: [],
  ...more,
});

function stage(answer: unknown, chests = 0) {
  const asked: FriendsRequest[] = [];
  const book = createFriendsBook((request) => {
    asked.push(request);
    if (answer instanceof Error) return Promise.reject(answer);
    return Promise.resolve(Response.json(answer));
  });
  const held = createStore({
    clock: () => 1_000,
    newSeed: () => 7,
    storage: { getItem: () => null, setItem: () => undefined },
  });
  const born = held.getState();
  const state: PlayerState = {
    ...born,
    tier: elementTier("friends"),
    heroes: { ...born.heroes, chests, arrival: 0 },
  };
  const taken = { done: (() => undefined) as (taken: boolean) => void };
  const props: ComponentProps<typeof FriendsTab> = {
    lang: "fr",
    hidden: false,
    book,
    store: {
      ...held,
      getState: () => state,
      getFriendChests: () => 0,
      takeFriendChests: () =>
        new Promise((done) => {
          taken.done = done;
        }),
    },
    onScene: vi.fn(),
    onLeave: vi.fn(),
  };
  return { asked, book, props, taken };
}

type Inside = ComponentProps<typeof FriendPlaces>;

function open(props: ComponentProps<typeof FriendsTab>) {
  const tab = mountLive(FriendsTab, props);
  const inner = () => {
    const held = tab.tree() as ReactElement<never>;
    const Page = held.type as (all: never) => unknown;
    return mountLive(Page, held.props);
  };
  return { tab, inner };
}
const html = (node: unknown): string => renderToStaticMarkup(node as ReactNode);
const button = (node: unknown, testId: string) =>
  (walk(node) as ReactElement<{ "data-testid"?: string; onClick?: () => void }>[]).find(
    ({ props }) => props["data-testid"] === testId,
  );

beforeEach(() => {
  noted.mockClear();
  vi.stubGlobal("document", { activeElement: null });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("l'onglet Amis, ses trois états (F-05)", () => {
  it("l'attente se dit, puis la page", async () => {
    const { props, asked } = stage(page());
    const { tab } = open(props);
    expect(html(tab.tree())).toContain("Un instant…");
    await answersIn();
    expect(asked).toEqual([{}]);
    expect(html(tab.tree())).toContain('data-testid="friends"');
  });

  it("la panne se dit, garde les coffres et propose de réessayer", async () => {
    const { props, asked } = stage(new Error("coupure"));
    const { tab } = open(props);
    await answersIn();
    expect(html(tab.tree())).toContain("Vos coffres sont gardés.");
    const told = tab.tree() as ReactElement<{ retry: () => void }>;
    told.props.retry();
    await answersIn();
    expect(asked).toHaveLength(2);
  });

  it("sans serveur : l'onglet le dit, sans bouton", () => {
    const { props } = stage(page());
    const shown = html(open({ ...props, book: null }).tab.tree());
    expect(shown).toContain("Les amis demandent une partie en ligne.");
    expect(shown).not.toContain("<button");
  });
});

describe("les dix places (planche B)", () => {
  const places = (answer: unknown, lang: "fr" | "en" = "fr") =>
    html(
      FriendPlacesNow({
        lang,
        page: answer as Inside["page"],
        taking: false,
        onTake: () => undefined,
        onFriend: () => undefined,
      }),
    );
  const FriendPlacesNow = (props: Inside) => mountLive(FriendPlaces, props).tree();

  it("neuf places à remplir et le gros coffre au bout, sans une phrase à l'écran", () => {
    const shown = places(page());
    expect(shown.match(/data-place="empty"/g)).toHaveLength(9);
    expect(shown.match(/data-place="bonus"/g)).toHaveLength(1);
    expect(shown).toContain("0/10");
    expect(shown).toContain(`+${String(FRIENDS.bonusChests)}`);
    expect(shown).not.toMatch(/<p>/);
  });

  it("un seul « Prendre », sur la dernière place gagnée, avec le point jaune", () => {
    const friends = [friend(1, true), friend(2, true), friend(3, false)];
    const shown = places(page({ counted: 2, paid: 2, chests: 2, friends }));
    expect(shown.match(/data-testid="friends-take"/g)).toHaveLength(1);
    expect(shown).toContain("Prendre 2");
    expect(shown.match(/wait-dot/g)).toHaveLength(1);
    expect(shown).toContain('aria-label="Ami 3, pas encore compté"');
    expect(places(page({ counted: 1, paid: 1, chests: 1 }), "en")).toContain("Take");
  });

  it("après le dixième, on compte jusqu'à trente", () => {
    const friends = Array.from({ length: 12 }, (_, index) => friend(index + 1, true));
    const shown = places(page({ counted: 12, paid: 12, friends }));
    expect(shown).toContain(`12/${String(FRIENDS.paidPerSeason)}`);
    expect(shown).not.toContain('data-place="bonus"');
  });

  it("l'aide dit les récoltes du palier où l'ami compte, tirées de la table (F-01)", () => {
    const unlock = UNLOCKS.find(({ tier }) => tier === FRIENDS.countTier);
    expect(unlock?.condition).toEqual({ counter: "mapHarvests", atLeast: harvestsToCount() });
    expect(friendsLegend("fr")[0]?.text).toContain(`${String(harvestsToCount())} récoltes`);
    for (const lang of ["fr", "en"] as const)
      for (const { text } of friendsLegend(lang)) expect(text).not.toMatch(/palier|stage|\{/i);
  });
});

describe("prendre les coffres", () => {
  it("au toucher, « Un instant… » sans point ; accepté, les coffres s'ouvrent sur place", async () => {
    const friends = [friend(1, true)];
    const { props, taken } = stage(page({ counted: 1, paid: 1, chests: 1, friends }), 1);
    const { inner } = open(props);
    await answersIn();
    const view = inner();
    propsOf(view.tree(), FriendPlaces)?.onTake(1);
    expect(propsOf(view.tree(), FriendPlaces)?.taking).toBe(true);
    taken.done(true);
    await answersIn();
    expect(props.onScene).toHaveBeenCalledWith(expect.objectContaining({ left: 0 }));
    expect(propsOf(view.tree(), FriendPlaces)?.taking).toBe(false);
  });

  it("acceptés sans pouvoir s'ouvrir : l'écran dit où ils attendent", async () => {
    const { props, taken } = stage(page({ counted: 1, paid: 1, chests: 1 }), 0);
    const { inner } = open(props);
    await answersIn();
    const view = inner();
    propsOf(view.tree(), FriendPlaces)?.onTake(1);
    taken.done(true);
    await answersIn();
    expect(html(view.tree())).toContain("Vos coffres vous attendent dans le Symbiosome.");
  });

  it("refusés : rien ne s'ouvre et la page se relit", async () => {
    const { props, taken, asked } = stage(page({ counted: 1, paid: 1, chests: 1 }), 5);
    const { inner } = open(props);
    await answersIn();
    const view = inner();
    propsOf(view.tree(), FriendPlaces)?.onTake(1);
    taken.done(false);
    await answersIn();
    expect(props.onScene).not.toHaveBeenCalled();
    expect(html(view.tree())).not.toContain("attendent");
    expect(asked).toEqual([{}, {}]);
  });

  it("onglet quitté pendant l'envoi : aucun coffre ne s'ouvre dans le dos du joueur", async () => {
    const { props, taken } = stage(page({ counted: 1, paid: 1, chests: 1 }), 1);
    const { inner } = open(props);
    await answersIn();
    const view = inner();
    propsOf(view.tree(), FriendPlaces)?.onTake(1);
    view.unmount();
    taken.done(true);
    await answersIn();
    expect(props.onScene).not.toHaveBeenCalled();
  });
});

describe("les vues de l'onglet", () => {
  it("QR code et Vos amis s'ouvrent à la place, « Retour » ramène aux places", async () => {
    const news = [{ id: 4, kind: "arrived", name: "Ami 1", seen: false }];
    const { props, asked } = stage(page({ friends: [friend(1, false)], news }));
    const { inner } = open(props);
    await answersIn();
    const view = inner();
    propsOf(view.tree(), FriendShare)?.onQr();
    expect(propsOf(view.tree(), FriendQr)?.code).toBe(CODE);
    expect(propsOf(view.tree(), FriendPlaces)).toBeNull();
    const back = walk(view.tree()).find(({ props: held }) => "onBack" in held);
    (back?.props as { onBack: () => void }).onBack();
    const all = walk(view.tree()).find(({ props: held }) => "onOpen" in held);
    expect(html(all)).toContain(`Vos amis 1/${String(FRIENDS.maxFriends)}`);
    expect(html(all)).toContain("wait-dot");
    (all?.props as { onOpen: () => void }).onOpen();
    const list = propsOf(view.tree(), FriendList);
    expect(list?.page.friends).toHaveLength(1);
    list?.onNews?.();
    expect(asked).toContainEqual({ vues: 4 });
    expect(noted.mock.calls.flat()).toEqual(["friendQrOpen", "friendListOpen"]);
  });

  it("ni ami ni nouvelle : la ligne « Vos amis » n'existe pas", async () => {
    const { props } = stage(page());
    const { inner } = open(props);
    await answersIn();
    expect(html(inner().tree())).not.toContain("Vos amis");
  });

  it("toucher un ami ouvre sa fiche ; on finit l'amitié en deux temps (F-13)", async () => {
    const { props, asked } = stage(page({ friends: [friend(7, true)], counted: 1, paid: 1 }));
    const { inner } = open(props);
    await answersIn();
    const view = inner();
    const held = friend(7, true);
    propsOf(view.tree(), FriendPlaces)?.onFriend(held);
    expect(noted).toHaveBeenCalledWith("friendSheet");
    const sheet = walk(view.tree()).find(({ props: one }) => "friend" in one) as
      ReactElement<never> | undefined;
    const card = mountLive(sheet?.type as (all: never) => unknown, sheet?.props as never);
    expect(html(card.tree())).toContain("Ami 7");
    expect(html(card.tree())).not.toContain("player-map");
    expect(propsOf(card.tree(), PlayerCard)?.facts.human).toBe(true);
    const end = propsOf(card.tree(), EndFriendship);
    if (end === null) throw new Error("bouton absent");
    const asks = mountLive(EndFriendship, end);
    expect(html(asks.tree())).toMatch(/^<button[^>]*>Ne plus être amis<\/button>$/);
    button(asks.tree(), "friend-end")?.props.onClick?.();
    expect(html(asks.tree())).toContain("Ami 7 quitte vos amis et le saura.");
    expect(asked).toEqual([{}]);
    button(asks.tree(), "friend-end-confirm")?.props.onClick?.();
    await answersIn();
    expect(asked).toContainEqual({ finir: 7 });
  });
});

describe("Vos amis, la liste", () => {
  it("dit qui vous a invité, qui ne compte pas encore, et les nouvelles", () => {
    const friends = [friend(1), friend(2, false), friend(3, true, { name: null })];
    const news = [
      { id: 1, kind: "arrived" as const, name: "Ami 2", seen: true },
      { id: 2, kind: "ended" as const, name: null, seen: false },
    ];
    const list = mountLive(FriendList, {
      lang: "fr",
      page: { code: CODE, counted: 1, paid: 1, chests: 0, friends, news },
      onNews: undefined,
      onFriend: () => undefined,
    });
    const shown = html(list.tree());
    expect(shown).toContain("Vous a invité");
    expect(shown).toContain("Pas encore compté");
    expect(shown).toContain("Un ami n’est plus votre ami.");
    expect(shown.indexOf("n’est plus votre ami")).toBeLessThan(shown.indexOf("entre dans le jeu"));
  });
});

describe("le lien", () => {
  const share = (extra: Readonly<Record<string, unknown>>) => {
    vi.stubGlobal("navigator", extra);
    return mountLive(FriendShare, { lang: "fr", code: CODE, onQr: () => undefined });
  };

  it("un seul bouton principal : partager si l'appareil le sait, sinon copier (G-10)", () => {
    const phone = html(share({ share: () => Promise.resolve() }).tree());
    expect(phone.match(/class="button"/g)).toHaveLength(1);
    expect(phone).toContain("Partager le lien");
    expect(phone).toContain("origins27.com/?ami=K7PM2Q");
    const desk = html(share({}).tree());
    expect(desk.match(/class="button"/g)).toHaveLength(1);
    expect(desk).toContain("Copier le lien");
    expect(desk).not.toContain("Partager");
  });

  it("copié : dit et compté ; refusé : le lien reste là, à sélectionner", async () => {
    const good = share({ clipboard: { writeText: () => Promise.resolve() } });
    button(good.tree(), "friends-copy")?.props.onClick?.();
    await answersIn();
    expect(html(good.tree())).toContain("Lien copié.");
    expect(noted.mock.calls).toEqual([["friendLinkCopied"]]);
    good.unmount();
    const bad = share({});
    button(bad.tree(), "friends-copy")?.props.onClick?.();
    await answersIn();
    expect(html(bad.tree())).toContain("Votre appareil refuse la copie.");
    expect(html(bad.tree())).toContain("origins27.com/?ami=K7PM2Q");
    expect(noted).toHaveBeenCalledOnce();
  });
});
