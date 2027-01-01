import { createPlayer, orderTier, serializeState, withCrowd } from "@o27/core";
import type { HumanCard, PlayerState } from "@o27/core";
import { FRIENDS, elementTier, zoneNameKey } from "@o27/data";
import type { FriendsRequest } from "@o27/data";
import type { FriendRead } from "@o27/data/friends-page";
import type * as React from "react";
import { createElement } from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PAGE_FRESH_MS, createFriendsBook } from "../game/friendsBook";
import { harvestsToCount } from "../game/friendsText";
import { humanCard } from "../game/human.fixture";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import { SAVE_KEY } from "../game/keptGame";
import { takeFreshFocus } from "../game/mapFocus";
import { forgetHiddenNames, hideName } from "../game/nameVeil";
import { allied } from "../game/neighbours.fixture";
import { NameReports } from "../game/reportDesk";
import { createStore } from "../game/store";
import type { FriendTaking } from "../game/store";
import { translate } from "../game/text";
import { UNLOCKS } from "@o27/data";
import { BackLink } from "./BackLink";
import { EndFriendship } from "./EndFriendship";
import { FriendList } from "./FriendList";
import { FriendRequests } from "./FriendRequests";
import { FriendPlaces, friendsLegend } from "./FriendPlaces";
import { FriendQr } from "./FriendQr";
import { FriendShare } from "./FriendShare";
import { FriendsTab } from "./FriendsTab";
import { LegendButton } from "./IconLegend";
import { ReportName } from "./ReportName";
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
  requests: [],
  sent: [],
  ...more,
});

function stage(first: unknown, chests = 0) {
  const asked: FriendsRequest[] = [];
  let answer = first;
  let now = 1_000;
  const book = createFriendsBook(
    (request) => {
      asked.push(request);
      if (answer instanceof Error) return Promise.reject(answer);
      return Promise.resolve(Response.json(answer));
    },
    () => now,
  );
  const housed = createPlayer(7, 1_000, 1_000);
  const save = serializeState({
    ...housed,
    tier: 4,
    organelles: { ...housed.organelles, symbiosome: 1 },
  });
  const held = createStore({
    clock: () => 1_000,
    newSeed: () => 7,
    storage: { getItem: (key) => (key === SAVE_KEY ? save : null), setItem: () => undefined },
  });
  const born = held.getState();
  const state: PlayerState = {
    ...born,
    tier: elementTier("friends"),
    organelles: { ...born.organelles, symbiosome: 1 },
    heroes: { ...born.heroes, chests, arrival: 0 },
  };
  const taken = {
    done: (() => undefined) as (taken: boolean) => void,
    state: "none" as FriendTaking,
    sent: 0,
    tell: () => undefined as unknown,
  };
  const listeners = new Set<() => void>();
  taken.tell = () => {
    for (const listener of listeners) listener();
  };
  const props: ComponentProps<typeof FriendsTab> = {
    lang: "fr",
    hidden: false,
    book,
    store: {
      ...held,
      getState: () => state,
      subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      getFriendChests: () => 0,
      getFriendTaking: () => taken.state,
      takeFriendChests: () => {
        taken.state = "sent";
        taken.sent += 1;
        taken.tell();
        return new Promise((done) => {
          taken.done = (accepted) => {
            taken.state = "none";
            taken.tell();
            done(accepted);
          };
        });
      },
    },
    onScene: vi.fn(),
    onLeave: vi.fn(),
  };
  const later = (ms: number) => (now += ms);
  return { asked, book, props, taken, later, then: (next: unknown) => (answer = next) };
}

type Inside = ComponentProps<typeof FriendPlaces>;

function open(props: ComponentProps<typeof FriendsTab>) {
  const tab = mountLive(FriendsTab, props);
  const inner = (attach?: (tree: unknown) => void) => {
    const held = tab.tree() as ReactElement<never>;
    const Page = held.type as (all: never) => unknown;
    return mountLive(Page, held.props, attach);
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
  forgetHiddenNames();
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

  it("rouvert trop tard et hors réseau : la panne est dite, avec « Réessayer » (ADR 0226)", async () => {
    const { props, later, then } = stage(page());
    open(props);
    await answersIn();
    then(new Error("coupure"));
    later(PAGE_FRESH_MS);
    const { tab } = open(props);
    expect(html(tab.tree())).toContain("Un instant…");
    await answersIn();
    expect(html(tab.tree())).toContain("Vos coffres sont gardés.");
    expect(html(tab.tree())).toContain('data-testid="friends-retry"');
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
  const help = (lang: "fr" | "en"): string => {
    const view = mountLive(FriendPlaces, {
      ...{ lang, page: page(), taking: false },
      ...{ onTake: () => undefined, onFriend: () => undefined },
    });
    propsOf(view.tree(), LegendButton)?.legend.toggle();
    return html(view.tree());
  };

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
    for (const lang of ["fr", "en"] as const) {
      const said = help(lang);
      expect(said).not.toMatch(/palier|stage|\{/i);
      expect(said.split(String(harvestsToCount())).length).toBeGreaterThan(2);
    }
    expect(help("fr")).toContain(`${String(harvestsToCount())} récoltes`);
  });

  it("la légende dit les signes de la page, la place gagnée comprise", () => {
    const shown = places(page({ counted: 1, paid: 1 }));
    expect(shown).toContain('data-place="held"');
    const said = help("fr");
    expect(said).toMatch(/data-legend="held"[^]*?data-icon="done"[^]*?Elle vous reste\./);
    expect(said).not.toContain('data-icon="chest"');
    expect(friendsLegend("fr").map(({ id }) => id)).toEqual(["held", "clock", "bonus"]);
    const order = ["Un coffre de héros par ami", "ces 5 récoltes", "Au plus 30 amis"].map((one) =>
      said.indexOf(one.replace("5", String(harvestsToCount()))),
    );
    expect(order[0]).toBeGreaterThan(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });
});

describe("prendre les coffres", () => {
  const board = (view: { readonly tree: () => unknown }): string => {
    const held = propsOf(view.tree(), FriendPlaces);
    if (held === null) throw new Error("places absentes");
    return html(mountLive(FriendPlaces, held).tree());
  };

  it("au toucher, « Prendre 2… » sans point, en français et en anglais", async () => {
    for (const [lang, label] of [
      ["fr", "Prendre 2…"],
      ["en", "Take 2…"],
    ] as const) {
      const { props } = stage(page({ counted: 2, paid: 2, chests: 2 }));
      const { inner } = open({ ...props, lang });
      await answersIn();
      const view = inner();
      expect(board(view)).toContain("wait-dot");
      propsOf(view.tree(), FriendPlaces)?.onTake(2);
      expect(board(view)).toContain(label);
      expect(board(view)).not.toContain("wait-dot");
    }
  });

  it("sans réseau : la panne se dit, et l'attente survit au changement d'onglet", async () => {
    const { props, taken } = stage(page({ counted: 1, paid: 1, chests: 1 }));
    const { inner } = open(props);
    await answersIn();
    const first = inner();
    propsOf(first.tree(), FriendPlaces)?.onTake(1);
    first.unmount();
    const again = inner();
    expect(propsOf(again.tree(), FriendPlaces)?.taking).toBe(true);
    expect(board(again)).toContain('aria-disabled="true"');
    expect(html(again.tree())).not.toContain("Le serveur ne répond pas");
    taken.state = "unanswered";
    taken.tell();
    expect(html(again.tree())).toMatch(/role="alert"[^>]*>Le serveur ne répond pas\./);
    expect(propsOf(again.tree(), FriendPlaces)?.taking).toBe(true);
    taken.done(true);
    await answersIn();
    expect(html(again.tree())).not.toContain("Le serveur ne répond pas");
    expect(taken.sent).toBe(1);
  });

  it("acceptés : le bouton et son point partent sans attendre la relecture", async () => {
    const friends = [friend(1, true)];
    const { props, taken, then } = stage(page({ counted: 1, paid: 1, chests: 1, friends }));
    const { tab, inner } = open(props);
    await answersIn();
    const view = inner();
    expect(html(tab.tree())).toMatch(/friends-take[^]*wait-dot/);
    propsOf(view.tree(), FriendPlaces)?.onTake(1);
    then(new Error("coupure"));
    view.unmount();
    taken.done(true);
    await answersIn();
    await answersIn();
    expect(html(tab.tree())).toContain('data-testid="friend-places"');
    expect(html(tab.tree())).not.toMatch(/friends-take|wait-dot/);
  });

  it("au toucher, le bouton attend ; accepté, les coffres s'ouvrent sur place", async () => {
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
    const scrollIntoView = vi.fn();
    const view = inner((tree) => {
      const note = walk(tree).find((one) => {
        const { "data-testid": testId } = one.props as { "data-testid"?: string };
        return testId === "friends-stored";
      }) as ReactElement<{ ref: { current: unknown } }> | undefined;
      if (note !== undefined) note.props.ref.current = { scrollIntoView };
    });
    propsOf(view.tree(), FriendPlaces)?.onTake(1);
    taken.done(true);
    await answersIn();
    expect(html(view.tree())).toContain("Vos coffres vous attendent dans le Symbiosome.");
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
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
    const refused = "Ces coffres ne sont plus là\u00A0: ils ont déjà été pris.";
    expect(html(view.tree())).toContain(refused);
    expect(asked).toEqual([{}, {}]);
    propsOf(view.tree(), FriendPlaces)?.onTake(1);
    expect(html(view.tree())).not.toContain(refused);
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
    const total = `1/${String(FRIENDS.maxFriends)}`;
    expect(html(all)).toContain(`>Vos amis <span class="friends-number">${total}</span></span>`);
    (all?.props as { onOpen: () => void }).onOpen();
    const list = propsOf(view.tree(), FriendList);
    expect(list?.page.friends).toHaveLength(1);
    list?.onNews?.();
    expect(asked).toContainEqual({ vues: 4 });
    expect(noted.mock.calls.flat()).toEqual(["friendQrOpen", "friendListOpen"]);
  });

  it("une nouvelle neuve se dit en attente sur Vos amis, sans l'or d'une récompense", async () => {
    const news = [4, 5].map((id) => ({ id, kind: "arrived", name: "Ami 1", seen: false }));
    const line = async (lang: "fr" | "en", seen: boolean): Promise<string> => {
      const told = news.map((one) => ({ ...one, seen }));
      const { props } = stage(page({ friends: [friend(1, false)], news: told }));
      const { inner } = open({ ...props, lang });
      await answersIn();
      return html(walk(inner().tree()).find(({ props: held }) => "onOpen" in held));
    };
    const total = `1/${String(FRIENDS.maxFriends)}`;
    const fresh = await line("fr", false);
    expect(fresh).toContain(`aria-label="Vos amis ${total}, 2 en attente"`);
    expect(fresh).toMatch(/class="wait-badge is-alert on-page"[^>]*>2</);
    expect(fresh).not.toContain("wait-dot");
    expect(await line("en", false)).toContain(`aria-label="Your friends ${total}, 2 waiting"`);
    const read = await line("fr", true);
    expect(read).toContain(`aria-label="Vos amis ${total}"`);
    expect(read).not.toMatch(/wait-badge|wait-dot/);
  });

  it("Vos amis ouvert : le point est éteint au retour", async () => {
    const news = [{ id: 4, kind: "arrived", name: "Ami 1", seen: false }];
    const { props } = stage(page({ friends: [friend(1, false)], news }));
    const { tab, inner } = open(props);
    await answersIn();
    expect(html(tab.tree())).toContain("wait-badge");
    const view = inner();
    const all = walk(view.tree()).find(({ props: held }) => "onOpen" in held);
    (all?.props as { onOpen: () => void }).onOpen();
    propsOf(view.tree(), FriendList)?.onNews?.();
    expect(html(tab.tree())).not.toContain("wait-badge");
  });

  it("Retour est celui des Réglages", async () => {
    const { props } = stage(page());
    const { inner } = open(props);
    await answersIn();
    const view = inner();
    propsOf(view.tree(), FriendShare)?.onQr();
    const back = propsOf(view.tree(), BackLink);
    expect(back?.testId).toBe("friends-back");
    expect(html(view.tree())).toMatch(/class="link-button back-link"[^>]*>[^]*?Retour</);
  });

  it("de la fiche d'un ami, Retour rend le focus à sa ligne de Vos amis", async () => {
    const { props } = stage(page({ friends: [friend(7, true), friend(8, true)], counted: 2 }));
    const { inner } = open(props);
    await answersIn();
    const focused: string[] = [];
    let missing = "";
    const root = {
      querySelector: (query: string) => {
        const id = /"([^"]+)"/.exec(query)?.[1] ?? "";
        return id === missing ? null : { focus: () => focused.push(id) };
      },
    };
    const view = inner((tree) => {
      const [top] = walk(tree) as ReactElement<{ ref?: { current: unknown } }>[];
      if (top?.props.ref !== undefined) top.props.ref.current = root;
    });
    const touch = (testId: string, act: () => void): void => {
      vi.stubGlobal("document", { activeElement: { getAttribute: () => testId } });
      act();
      view.tree();
    };
    touch("friends-all", () => {
      const all = walk(view.tree()).find(({ props: held }) => "onOpen" in held);
      (all?.props as { onOpen: () => void }).onOpen();
    });
    touch("friend-row-8", () => propsOf(view.tree(), FriendList)?.onFriend(friend(8, true)));
    touch("friends-back", () => propsOf(view.tree(), BackLink)?.onBack());
    expect(focused).toEqual(["friends-back", "friends-back", "friend-row-8"]);
    touch("friend-row-8", () => propsOf(view.tree(), FriendList)?.onFriend(friend(8, true)));
    missing = "friend-row-8";
    touch("friends-back", () => propsOf(view.tree(), BackLink)?.onBack());
    expect(focused.slice(3)).toEqual(["friends-back", "friends-back"]);
    touch("friends-back", () => propsOf(view.tree(), BackLink)?.onBack());
    expect(focused.at(-1)).toBe("friends-all");
  });

  it("la demande traitée a disparu : Retour ne met le focus sur aucun autre bouton", async () => {
    const request = { name: "Ragophe", portrait: null, slot: 12 };
    const { props } = stage(page({ requests: [request] }));
    const { inner } = open(props);
    await answersIn();
    const focused: string[] = [];
    const root = {
      querySelector: (query: string) => {
        const id = /"([^"]+)"/.exec(query)?.[1] ?? "";
        return id === "friend-request-12" ? null : { focus: () => focused.push(id) };
      },
    };
    const view = inner((tree) => {
      const [top] = walk(tree) as ReactElement<{ ref?: { current: unknown } }>[];
      if (top?.props.ref !== undefined) top.props.ref.current = root;
    });
    vi.stubGlobal("document", { activeElement: { getAttribute: () => "friend-request-12" } });
    propsOf(view.tree(), FriendRequests)?.onRequest(request);
    view.tree();
    expect(focused).toEqual(["friends-back"]);
    root.querySelector = (query) =>
      /friend-request-12|friends-back/.test(query) ? null : { focus: () => focused.push(query) };
    propsOf(view.tree(), BackLink)?.onBack();
    expect(html(view.tree())).toContain('data-testid="friends"');
    expect(focused).toEqual(["friends-back"]);
  });

  it("Voir sur la carte, depuis la fiche d'un ami, demande sa case, compte le geste et quitte Ma partie", async () => {
    const held = friend(7, true, { slot: 12 });
    const { props } = stage(page({ friends: [held], counted: 1, paid: 1 }));
    const card = { ...humanCard(12, "krk"), zone: 0, x: 31, y: -44, species: "Lycocaris pelagica" };
    const seen = { ...withCrowd(allied(), { cards: [card] }), tier: elementTier("worldMap") };
    const { inner } = open({ ...props, store: { ...props.store, getState: () => seen } });
    await answersIn();
    const view = inner();
    propsOf(view.tree(), FriendPlaces)?.onFriend(held);
    const sheet = walk(view.tree()).find(({ props: one }) => "friend" in one) as
      ReactElement<never> | undefined;
    const shown = mountLive(sheet?.type as (all: never) => unknown, sheet?.props as never);
    expect(html(shown.tree())).toMatch(
      /Ragophe<\/h3><p class="player-species"[^>]*>Lycocaris pelagica</,
    );
    noted.mockClear();
    takeFreshFocus();
    propsOf(shown.tree(), PlayerCard)?.onMap?.();
    expect(takeFreshFocus()).toEqual({ spot: { x: 31, y: -44 }, marked: true, id: "o:12" });
    expect(noted.mock.calls).toEqual([["playerMap"]]);
    expect(props.onLeave).toHaveBeenCalledOnce();
  });

  const NAMED = { name: "Vilain", species: "Lycocaris pelagica" };

  async function named(tier: number = elementTier("friends")) {
    const held = friend(7, true, { slot: 12, name: NAMED.name });
    const { props } = stage(page({ friends: [held], counted: 1, paid: 1 }));
    const cards = [{ ...humanCard(12), ...NAMED }];
    let seen = { ...withCrowd(allied(), { cards }), tier };
    const { inner } = open({ ...props, store: { ...props.store, getState: () => seen } });
    await answersIn();
    const view = inner();
    propsOf(view.tree(), FriendPlaces)?.onFriend(held);
    const sheet = walk(view.tree()).find(({ props: one }) => "friend" in one) as
      ReactElement<never> | undefined;
    if (sheet === undefined) throw new Error("fiche absente");
    const card = mountLive(sheet.type as (all: never) => unknown, sheet.props);
    const crowd = (next: readonly HumanCard[]): void => {
      seen = { ...seen, ...withCrowd(seen, { cards: next }) };
      card.set(sheet.props);
    };
    return { card, crowd };
  }

  it("le nom qu'on vient de cacher ne revient pas sur la fiche d'un ami sorti de la foule", async () => {
    const { card, crowd } = await named();
    expect(html(card.tree())).toContain(">Vilain</h3>");
    hideName(NAMED);
    crowd([]);
    expect(html(card.tree())).toContain(`>${NAMED.species}</h3>`);
    expect(html(card.tree())).not.toContain("Vilain");
  });

  it("la fiche d'un ami propose de signaler son nom, sauf pendant « Ne plus être amis »", async () => {
    const { card } = await named();
    const desk = { ask: () => Promise.reject(new Error("rien")), store: { nameReported: vi.fn() } };
    const seen = () =>
      html(createElement(NameReports.Provider, { value: desk }, card.tree() as ReactElement));
    expect(seen()).toContain(">Signaler ce nom</button>");
    propsOf(card.tree(), EndFriendship)?.onAsk?.(true);
    expect(seen()).not.toContain("Signaler ce nom");
  });

  it("la fiche d'un ami dit que ses combats ne donnent pas d'essences, dès leur palier (ADR 0256)", async () => {
    const said = 'data-testid="friend-fights"';
    const { card } = await named(orderTier("followHero"));
    expect(html(card.tree())).toContain(said);
    propsOf(card.tree(), EndFriendship)?.onAsk?.(true);
    expect(html(card.tree())).not.toContain(said);
    const early = await named(orderTier("followHero") - 1);
    expect(html(early.card.tree())).not.toContain(said);
  });

  it("un nom qu'on cache change aussitôt dans la liste ouverte", async () => {
    const list = [friend(7, true, { slot: 12, name: NAMED.name })];
    const { props } = stage(page({ friends: list, counted: 1, paid: 1 }));
    const { tab, inner } = open(props);
    await answersIn();
    const view = inner();
    const all = walk(view.tree()).find(({ props: held }) => "onOpen" in (held as object));
    (all?.props as { onOpen: () => void }).onOpen();
    expect(html(view.tree())).toContain("Vilain");
    hideName(NAMED);
    view.set((tab.tree() as ReactElement<never>).props);
    expect(html(view.tree())).toContain(NAMED.species);
    expect(html(view.tree())).not.toContain("Vilain");
  });

  it("la question « Ne plus être amis » cache le signalement sans l'oublier", async () => {
    const { card } = await named();
    const away = () => propsOf(card.tree(), ReportName)?.isAway;
    expect(away()).toBe(false);
    propsOf(card.tree(), EndFriendship)?.onAsk?.(true);
    expect(away()).toBe(true);
    propsOf(card.tree(), EndFriendship)?.onAsk?.(false);
    expect(away()).toBe(false);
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

describe("finir une amitié, étape par étape (F-13)", () => {
  function ending() {
    const answer = { give: (() => undefined) as (ended: boolean) => void };
    const onEnd = vi.fn(() => new Promise<boolean>((done) => (answer.give = done)));
    const onEnded = vi.fn();
    const view = mountLive(EndFriendship, { lang: "fr", name: "Ami 7", onEnd, onEnded });
    const press = (testId: string): void => {
      button(view.tree(), testId)?.props.onClick?.();
    };
    const off = (testId: string) =>
      (button(view.tree(), testId)?.props as { disabled?: boolean } | undefined)?.disabled;
    press("friend-end");
    return { answer, onEnd, onEnded, view, press, off };
  }

  it("pendant l'envoi, « Rester amis » est éteint et la confirmation reste", () => {
    const { view, press, off } = ending();
    expect(off("friend-end-keep")).toBe(false);
    press("friend-end-confirm");
    expect([off("friend-end-keep"), off("friend-end-confirm")]).toEqual([true, true]);
    expect(html(view.tree())).toContain("Ami 7 quitte vos amis et le saura.");
  });

  it("pendant l'envoi, « Ne plus être amis… »", () => {
    const { view, press } = ending();
    press("friend-end-confirm");
    expect(html(view.tree())).toContain(">Ne plus être amis…</button>");
    view.set({ lang: "en", name: "Ami 7", onEnd: vi.fn(), onEnded: vi.fn() });
    expect(html(view.tree())).toContain(">Stop being friends…</button>");
  });

  it("fiche quittée pendant l'envoi : la réponse ne déplace plus le joueur", async () => {
    const { answer, onEnded, view, press } = ending();
    press("friend-end-confirm");
    view.unmount();
    answer.give(true);
    await answersIn();
    expect(onEnded).not.toHaveBeenCalled();
  });

  it("la fin d'amitié échoue : l'écran le dit et on peut réessayer", async () => {
    const { answer, onEnd, onEnded, view, press, off } = ending();
    press("friend-end-confirm");
    answer.give(false);
    await answersIn();
    expect(html(view.tree())).toContain("Le serveur n’a pas répondu. Réessayez.");
    expect([off("friend-end-keep"), off("friend-end-confirm")]).toEqual([false, false]);
    press("friend-end-confirm");
    answer.give(true);
    await answersIn();
    expect(onEnd).toHaveBeenCalledTimes(2);
    expect(onEnded).toHaveBeenCalledOnce();
  });

  it("« Rester amis » revient en arrière sans rien envoyer", () => {
    const { onEnd, view, press } = ending();
    press("friend-end-keep");
    expect(html(view.tree())).toMatch(/^<button[^>]*>Ne plus être amis<\/button>$/);
    expect(onEnd).not.toHaveBeenCalled();
  });
});

describe("Vos amis, la liste", () => {
  it("dit qui vous a invité, qui ne compte pas encore, et les nouvelles", () => {
    const friends = [
      friend(1, undefined, { host: true }),
      friend(2, false),
      friend(3, true, { name: null }),
      friend(4, undefined, { zone: 1 }),
    ];
    const news = [
      { id: 1, kind: "arrived" as const, name: "Ami 2", seen: true },
      { id: 2, kind: "ended" as const, name: null, seen: false },
    ];
    const list = mountLive(FriendList, {
      lang: "fr",
      page: { ...page(), counted: 1, paid: 1, friends, news },
      onNews: undefined,
      onFriend: () => undefined,
    });
    const shown = html(list.tree());
    expect(shown.match(/Vous a invité/g)).toHaveLength(1);
    expect(shown).toContain('Ami 1</span><span class="friend-row-beside"><span>Vous a invité');
    expect(shown).toContain(`<span>${translate("fr", zoneNameKey(1))}</span>`);
    expect(shown).toContain("<span>Pas encore compté</span>");
    expect(shown).not.toMatch(/voice-only|data-icon="clock"/);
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
    noted.mockClear();
    const bad = share({});
    button(bad.tree(), "friends-copy")?.props.onClick?.();
    await answersIn();
    expect(html(bad.tree())).toContain("Votre appareil refuse la copie.");
    expect(html(bad.tree())).toContain("origins27.com/?ami=K7PM2Q");
    expect(noted).not.toHaveBeenCalled();
  });

  it("copié sur un appareil qui partage : le signe de fait", async () => {
    const clipboard = { writeText: () => Promise.resolve() };
    const phone = share({ share: () => Promise.resolve(), clipboard });
    const copy = walk(phone.tree()).find(
      ({ props }) => (props as { testId?: string }).testId === "friends-copy",
    ) as ReactElement<{ onClick: () => void }> | undefined;
    copy?.props.onClick();
    await answersIn();
    const shown = html(phone.tree());
    expect(shown).toContain('data-icon="done"');
    expect(shown).not.toContain('data-icon="won"');
    phone.unmount();
  });
});
