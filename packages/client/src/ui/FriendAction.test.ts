import { withCrowd } from "@o27/core";
import type { HumanCard, PlayerState } from "@o27/core";
import { FRIENDS, elementTier } from "@o27/data";
import type { FriendsRequest } from "@o27/data";
import type * as React from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Friends } from "../game/friendDesk";
import type { FriendDesk } from "../game/friendDesk";
import { PAGE_FRESH_MS, sharedFriendsBook } from "../game/friendsBook";
import { harvestsToCount } from "../game/friendsText";
import { humanCard } from "../game/human.fixture";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import { allied } from "../game/neighbours.fixture";
import { createPlayedLink } from "../game/playedLink";
import { declared } from "../game/sheetRules";
import type { Lang } from "../game/text";
import { EndFriendship } from "./EndFriendship";
import { FriendAction } from "./FriendAction";
import { propsOf, walk } from "./heldHooks.fixture";
import { PlayerCard } from "./PlayerCard";
import { PlayerSheet } from "./PlayerSheet";
import { Voice } from "./Voice";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});
vi.mock("../game/gestures", () => ({ noteGesture: vi.fn() }));

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const css = disk.readFileSync(new URL("./FriendAction.css", import.meta.url), "utf8");
const TIER = elementTier("friends");
const held = Friends as unknown as { _currentValue: FriendDesk | null };
const human = (more: Partial<HumanCard> = {}): HumanCard => ({
  ...humanCard(12),
  ...{ zone: 0, x: 31, y: -44 },
  ...more,
});
const at = (tier: number, card: HumanCard = human()): PlayerState => ({
  ...withCrowd(allied(), { cards: [card] }),
  tier,
});
const thirty = Array.from({ length: FRIENDS.maxFriends }, (_, id) => ({
  ...{ id: id + 1, name: "Otzi", portrait: null },
}));
const HIS_FRIEND = { friends: [{ id: 4, name: "Ragophe", portrait: null, slot: 12 }] };
const FROM_HIM = { requests: [{ name: "Ragophe", portrait: null, slot: 12 }] };

type Answer = object | Error;

function stage(first: Answer, state = at(9), lang: Lang = "fr", slot = 12, toldName?: string) {
  let page = first;
  let word: Answer = {};
  let ended: Answer = {};
  let done = (): void => undefined;
  let now = 1_000;
  const asked: FriendsRequest[] = [];
  const seen: number[] = [];
  const reply = (body: Answer): Promise<Response> =>
    body instanceof Error ? Promise.reject(body) : Promise.resolve(Response.json(body));
  const whole = (part: Answer): Answer =>
    part instanceof Error
      ? part
      : {
          ...{ code: "K7PM2Q", counted: 0, chests: 0, friends: [], news: [] },
          ...{ requests: [], sent: [], ...part },
        };
  held._currentValue = {
    clock: () => now,
    ask: (request) => {
      asked.push(request);
      if ("finir" in request) return reply(ended);
      if (!("demander" in request || "repondre" in request)) return reply(whole(page));
      return new Promise<void>((free) => (done = free)).then(() => reply(word));
    },
    store: {
      friendPageAsked: () => () => undefined,
      getFriendRequests: () => 0,
      getSeenRequests: () => new Set(),
      getFriendChests: () => 0,
      friendRequestSeen: (one) => seen.push(one),
    },
    link: createPlayedLink(),
  };
  const onClose = vi.fn();
  const named = toldName === undefined ? {} : { toldName };
  const props = { ...{ state, lang, slot, onClose }, ...named };
  let sheet = mountLive(PlayerSheet, props);
  const focus = vi.fn();
  const action = () => propsOf(sheet.tree(), FriendAction);
  const board = mountLive<ComponentProps<typeof FriendAction> | null>(
    (props) => (props === null ? null : (FriendAction as (all: typeof props) => unknown)(props)),
    action(),
    (tree) => {
      const found = walk(tree).find(
        ({ props: one }) =>
          (one as { "data-testid"?: string })["data-testid"] === "friend-action-said",
      ) as ReactElement<{ ref: { current: unknown } }> | undefined;
      if (found !== undefined) found.props.ref.current = { focus };
    },
  );
  const draw = (): unknown => {
    board.set(action());
    return board.tree();
  };
  const html = (): string => renderToStaticMarkup(draw() as ReactNode);
  const buttons = () => {
    const shown: string[] = [];
    for (const [, tag = "", label = ""] of html().matchAll(/<button([^>]*)>([^<]*)</g))
      shown.push(`${/ disabled=/.test(tag) ? "éteint " : ""}${label}`);
    return shown;
  };
  const press = (id: string): void => {
    const found = walk(draw()).flatMap((node) =>
      typeof node.type === "function" && node.type !== Voice
        ? walk((node.type as (props: unknown) => unknown)(node.props))
        : [node],
    ) as ReactElement<{ "data-testid"?: string; onClick?: () => void }>[];
    found.find(({ props }) => props["data-testid"] === id)?.props.onClick?.();
  };
  const said = (id: string): string =>
    new RegExp(`data-testid="${id}">([^<]*)<`).exec(html())?.[1] ?? "";
  return {
    ...{ asked, seen, onClose, focus, action, html, buttons, press, draw },
    reopened: (ms: number, next: PlayerState = state) => {
      now += ms;
      sheet.unmount();
      sheet = mountLive(PlayerSheet, { ...props, state: next });
    },
    crowd: (...cards: HumanCard[]) => {
      sheet.set({ ...props, state: { ...withCrowd(state, { cards }), tier: state.tier } });
    },
    book: () => held._currentValue && sharedFriendsBook(held._currentValue),
    whole: () => renderToStaticMarkup(sheet.tree() as ReactNode),
    text: () => said("friend-action-said"),
    note: () => said("friend-action-note"),
    card: () => propsOf(sheet.tree(), PlayerCard),
    then: (next: { readonly page?: Answer; readonly word?: Answer; readonly ended?: Answer }) => {
      page = next.page ?? page;
      ended = next.ended ?? ended;
      word = next.word ?? word;
    },
    answered: async () => {
      done();
      await answersIn();
    },
  };
}

beforeEach(() => {
  vi.stubGlobal("document", { activeElement: null });
});
afterEach(() => {
  held._currentValue = null;
  vi.unstubAllGlobals();
});

describe("qui a le bouton (F-03, conception 5.6)", () => {
  it("rien avant le palier des amis, ni pour un organisme simulé, ni sans serveur", async () => {
    for (const [state, slot] of [
      [at(TIER - 1), 12],
      [at(9), 40],
      [at(9), at(9).slot],
    ] as const) {
      const t = stage({}, state, "fr", slot);
      await answersIn();
      expect(t.action()).toBeNull();
      expect(t.asked).toEqual([]);
    }
    held._currentValue = null;
    const alone = mountLive(PlayerSheet, {
      ...{ state: at(9), lang: "fr" as const, slot: 12, onClose: () => undefined },
    });
    expect(propsOf(alone.tree(), FriendAction)).toBeNull();
  });

  it("nommé par le lien, absent de la foule : la fiche a son bouton", async () => {
    const empty = { ...withCrowd(allied(), { cards: [] }), tier: 9 };
    const ask = stage({}, empty, "fr", 12, "Ragophe");
    await answersIn();
    expect(ask.asked).toEqual([{}]);
    expect(ask.buttons()).toEqual(["Demander en ami"]);
    const answer = stage(FROM_HIM, empty, "fr", 12, "Ragophe");
    await answersIn();
    expect(answer.buttons()).toEqual(["Accepter", "Refuser"]);
    expect(answer.seen).toEqual([12]);
    const early = stage({}, { ...empty, tier: TIER - 1 }, "fr", 12, "Ragophe");
    expect(early.action()).toBeNull();
  });

  it("dès ce palier : « Demander en ami », principal quand la carte n'est pas là (G-10)", async () => {
    const early = stage({}, at(TIER));
    await answersIn();
    expect(early.buttons()).toEqual(["Demander en ami"]);
    expect(early.html()).toContain('class="button"');
    const later = stage({}, at(9));
    await answersIn();
    expect(later.html()).toContain('class="button button-quiet"');
    expect(later.card()?.isMapQuiet).toBe(false);
  });
});

describe("demander (ADR 0226)", () => {
  it("le bouton attend, puis la fiche dit « Demande envoyée », et rien d'autre", async () => {
    for (const [lang, ask, wait, sent] of [
      ["fr", "Demander en ami", "Demander en ami…", "Demande envoyée"],
      ["en", "Ask to be friends", "Ask to be friends…", "Request sent"],
    ] as const) {
      const t = stage({}, at(9), lang);
      expect(t.text()).toBe(lang === "fr" ? "Un instant…" : "One moment…");
      await answersIn();
      expect(t.buttons()).toEqual([ask]);
      t.press("friend-ask");
      t.press("friend-ask");
      expect(t.buttons()).toEqual([wait]);
      expect(t.html()).toContain('aria-disabled="true"');
      t.then({ word: { asked: "sent" }, page: { sent: [12] } });
      await t.answered();
      expect(t.asked).toEqual([{}, { demander: 12 }, {}]);
      expect(t.buttons()).toEqual([]);
      expect([t.text(), t.note()]).toEqual([sent, ""]);
    }
  });

  it("elle l'avait demandé aussi : amis tout de suite, sans « Ne plus être amis » sous le doigt", async () => {
    const t = stage({});
    await answersIn();
    t.press("friend-ask");
    t.then({
      word: { asked: "friend" },
      page: HIS_FRIEND,
    });
    await t.answered();
    expect(t.text()).toBe("Ragophe est votre ami.");
    expect(t.buttons()).toEqual([]);
  });

  it.each([
    ["full", /^Vous avez 30 amis\. Pour faire de la place,/],
    ["theyAreFull", /^Ragophe n’a plus de place pour un ami en ce moment\.$/],
    ["tooYoung", new RegExp(`après ses ${String(harvestsToCount())} récoltes`)],
    ["limit", /^Au plus 10 demandes en 7 jours\./],
  ] as const)(
    "« %s » : le bouton s'éteint et dit pourquoi, juste dessous (G-13)",
    async (word, why) => {
      const t = stage({});
      await answersIn();
      t.press("friend-ask");
      t.then({ word: { asked: word } });
      await t.answered();
      expect(t.buttons()).toEqual(["éteint Demander en ami"]);
      expect(t.note()).toMatch(why);
      expect(t.html()).toMatch(/aria-describedby="([^"]+)"[^]*<p id="\1"/);
      expect(t.html()).toContain('class="friend-action-note"');
    },
  );

  it("parti de l'océan : une phrase, plus de bouton", async () => {
    const t = stage({});
    await answersIn();
    t.press("friend-ask");
    t.then({ word: { asked: "nobody" } });
    await t.answered();
    expect(t.buttons()).toEqual([]);
    expect(t.text()).toBe("Ragophe n’est plus dans votre océan.");
    expect(t.whole()).toMatch(/<button[^>]* disabled=""[^>]*data-testid="player-map"/);
    expect(t.whole()).not.toContain("player-zone");
  });

  it("il quitte la foule fiche ouverte : son nom et la phrase restent", async () => {
    const gone = stage({});
    await answersIn();
    expect(gone.whole()).toMatch(/data-testid="player-map"/);
    expect(gone.whole()).toContain("player-zone");
    gone.press("friend-ask");
    gone.then({ word: { asked: "nobody" } });
    await gone.answered();
    const sent = stage({ sent: [12] });
    await answersIn();
    for (const [t, said] of [
      [gone, "Ragophe n’est plus dans votre océan."],
      [sent, "Demande envoyée"],
    ] as const) {
      t.crowd();
      expect(t.whole()).toMatch(/<h2[^>]*>Ragophe<\/h2>/);
      expect(t.whole()).not.toContain("player-robot");
      expect(t.text()).toBe(said);
      expect(t.whole()).not.toMatch(/player-map|player-zone/);
    }
  });

  it.each([
    ["une panne", new Error("coupure")],
    ["un mot inconnu", { asked: "moon" }],
    ["« locked »", { asked: "locked" }],
  ])("%s : dit, et le bouton reste, sans rien affirmer", async (_, word) => {
    const t = stage({});
    await answersIn();
    t.press("friend-ask");
    t.then({ word });
    await t.answered();
    expect(t.buttons()).toEqual(["Demander en ami"]);
    expect(t.note()).toBe("Le serveur n’a pas répondu. Réessayez.");
    expect(t.html()).toContain('class="friend-action-note is-failed"');
    const failed = ".friend-action > .friend-action-note.is-failed";
    expect(declared(css, failed, "color")).toBe("var(--coral)");
    t.press("friend-ask");
    expect(t.note()).toBe("");
  });
});

describe("ce que la fiche sait avant de demander", () => {
  it("à trente amis, le bouton est éteint et dit comment faire de la place", async () => {
    const t = stage({ friends: thirty });
    await answersIn();
    expect(t.buttons()).toEqual(["éteint Demander en ami"]);
    expect(t.note()).toMatch(/^Vous avez 30 amis\./);
  });

  it("l'autre jeune dans la foule de l'appareil, qui peut être vieille : le serveur seul le dit", async () => {
    const t = stage({}, at(9, human({ tier: FRIENDS.countTier - 1 })));
    await answersIn();
    expect(t.buttons()).toEqual(["Demander en ami"]);
    expect(t.note()).toBe("");
    t.press("friend-ask");
    t.then({ word: { asked: "tooYoung" } });
    await t.answered();
    expect(t.buttons()).toEqual(["éteint Demander en ami"]);
    expect(t.note()).toMatch(/^Une espèce encore jeune/);
  });

  it("`requests` ou `sent` à `null` : on ne sait pas, et on ne propose que de réessayer", async () => {
    for (const unknown of [{ requests: null }, { sent: null }, new Error("coupure")]) {
      const t = stage(unknown);
      await answersIn();
      expect(t.buttons()).toEqual(["Réessayer"]);
      expect(t.note()).toBe("Le serveur n’a pas répondu. Réessayez.");
      t.then({ page: { sent: [12] } });
      t.press("friend-retry");
      expect(t.buttons()).toEqual(["Réessayer…"]);
      await answersIn();
      expect(t.text()).toBe("Demande envoyée");
    }
  });

  it("réessayer garde le bouton pendant l'attente et après un nouvel échec", async () => {
    for (const lost of [new Error("coupure"), { requests: null }]) {
      const t = stage(lost, at(9), "en");
      await answersIn();
      expect(t.note()).toBe("The server did not answer. Try again.");
      t.press("friend-retry");
      t.press("friend-retry");
      expect([t.buttons(), t.text(), t.note()]).toEqual([["Try again…"], "", ""]);
      expect(t.html()).toContain('aria-disabled="true"');
      expect(t.asked).toEqual([{}, {}]);
      await answersIn();
      expect(t.buttons()).toEqual(["Try again"]);
      expect(t.note()).toBe("The server did not answer. Try again.");
    }
  });

  it("vide, la note de l'amitié reste lue par le navigateur (ADR 0164)", () => {
    const empty = (property: string) => declared(css, ".friend-action > p:empty", property);
    expect(empty("position")).toBe("absolute");
    expect([empty("display"), empty("visibility")]).toEqual([null, null]);
  });

  it("la taille de la note ne vise que l'enfant direct", () => {
    const note = ".friend-action > .friend-action-note";
    expect(declared(css, note, "font-size")).toBe("var(--font-size-2)");
    const sized = css.split("}").filter((rule) => rule.includes("font-size:"));
    expect(sized.map((rule) => rule.split("{")[0]?.trim())).toEqual([note]);
  });

  it("déjà amis : « Ne plus être amis », qui finit la bonne amitié et ferme la fiche", async () => {
    const t = stage(HIS_FRIEND);
    await answersIn();
    const end = propsOf(t.draw(), EndFriendship);
    end?.onAsk?.(true);
    expect(t.card()?.onMap).toBeNull();
    t.then({ page: {} });
    expect(await end?.onEnd()).toBe(true);
    await answersIn();
    expect(t.asked).toEqual([{}, { finir: 4 }, {}]);
    expect(propsOf(t.draw(), EndFriendship)).not.toBeNull();
    end?.onEnded();
    expect(t.onClose).toHaveBeenCalledOnce();
  });

  it("la fin sans réponse : la confirmation reste ; si la page relue n'a plus l'ami, la fiche le suit", async () => {
    const t = stage(HIS_FRIEND);
    await answersIn();
    t.then({ ended: new Error("coupure") });
    expect(await propsOf(t.draw(), EndFriendship)?.onEnd()).toBe(false);
    await answersIn();
    expect(propsOf(t.draw(), EndFriendship)).not.toBeNull();
    t.then({ page: {} });
    expect(await propsOf(t.draw(), EndFriendship)?.onEnd()).toBe(false);
    await answersIn();
    expect(t.buttons()).toEqual(["Demander en ami"]);
  });

  it("l'autre a fini l'amitié pendant la question : Voir sur la carte revient", async () => {
    const t = stage(HIS_FRIEND);
    await answersIn();
    const end = propsOf(t.draw(), EndFriendship);
    if (end === null) throw new Error("bouton absent");
    const question = mountLive(EndFriendship, end);
    (question.tree() as ReactElement<{ onClick: () => void }>).props.onClick();
    question.tree();
    expect(t.card()?.onMap).toBeNull();
    t.then({ page: {} });
    await t.book()?.open();
    expect(propsOf(t.draw(), EndFriendship)).toBeNull();
    question.unmount();
    expect(t.card()?.onMap).not.toBeNull();
  });
});

describe("le focus après un geste (ADR 0164)", () => {
  it.each([
    ["friend-ask", {}, { word: { asked: "sent" }, page: { sent: [12] } }, 1],
    ["friend-accept", FROM_HIM, { word: { answered: "friend" }, page: {} }, 1],
    ["friend-refuse", FROM_HIM, { word: { answered: "refused" }, page: {} }, 1],
    ["friend-ask", {}, { word: new Error("coupure") }, 0],
    ["friend-accept", FROM_HIM, { word: new Error("coupure") }, 0],
  ] as const)(
    "après une réponse, le focus va à la phrase, sans défiler : %s",
    async (id, first, next, times) => {
      const t = stage(first);
      await answersIn();
      t.draw();
      expect(t.focus).not.toHaveBeenCalled();
      t.press(id);
      t.draw();
      t.then(next);
      await t.answered();
      t.draw();
      expect(t.focus.mock.calls).toEqual(times === 1 ? [[{ preventScroll: true }]] : []);
    },
  );
});

describe("rouvrir une fiche (ADR 0226, décision 10)", () => {
  it("carnet récent : la fiche propose tout de suite, sans relire la page", async () => {
    const t = stage({});
    await answersIn();
    t.reopened(PAGE_FRESH_MS - 1);
    expect(t.buttons()).toEqual(["Demander en ami"]);
    expect(t.asked).toEqual([{}]);
  });

  it("carnet trop vieux : la fiche attend avant de proposer", async () => {
    const t = stage({});
    await answersIn();
    t.then({ page: FROM_HIM });
    t.reopened(PAGE_FRESH_MS);
    expect([t.text(), t.buttons()]).toEqual(["Un instant…", []]);
    await answersIn();
    expect(t.buttons()).toEqual(["Accepter", "Refuser"]);
    t.then({ page: new Error("coupure") });
    t.reopened(PAGE_FRESH_MS);
    await answersIn();
    expect(t.buttons()).toEqual(["Réessayer"]);
  });

  it("une page d'une autre saison ne dit rien d'un joueur neuf", async () => {
    for (const before of [HIS_FRIEND, { sent: [12] }]) {
      const t = stage(before);
      await answersIn();
      t.then({ page: new Error("coupure") });
      t.reopened(PAGE_FRESH_MS, at(TIER, { ...humanCard(12, "krk"), zone: 0, x: 31, y: -44 }));
      const draws = [t.html()];
      await answersIn();
      draws.push(t.html());
      for (const shown of draws) expect(shown).not.toMatch(/Ne plus être amis|Demande envoyée/);
      expect(t.buttons()).toEqual(["Réessayer"]);
    }
  });
});

describe("répondre", () => {
  it("Accepter est le seul bouton principal, la demande est vue, puis ils sont amis", async () => {
    const t = stage(FROM_HIM);
    await answersIn();
    expect(t.text()).toBe("Ragophe vous demande en ami.");
    expect(t.buttons()).toEqual(["Accepter", "Refuser"]);
    expect(t.html().match(/class="button"/g)).toHaveLength(1);
    expect(t.card()?.isMapQuiet).toBe(true);
    expect(t.seen).toEqual([12]);
    t.press("friend-accept");
    expect(t.buttons()).toEqual(["Accepter…", "éteint Refuser"]);
    t.press("friend-refuse");
    t.then({ word: { answered: "friend" }, page: {} });
    await t.answered();
    expect(t.asked).toEqual([{}, { repondre: 12, accepte: true }, {}]);
    expect(t.text()).toBe("Ragophe est votre ami.");
    expect(t.buttons()).toEqual([]);
    expect(t.card()?.isMapQuiet).toBe(true);
  });

  it("refusée : dite ici, sans bouton sous le doigt", async () => {
    const t = stage(FROM_HIM);
    await answersIn();
    t.press("friend-refuse");
    expect(t.buttons()).toEqual(["éteint Accepter", "Refuser…"]);
    t.then({ word: { answered: "refused" }, page: {} });
    await t.answered();
    expect(t.asked[1]).toEqual({ repondre: 12, accepte: false });
    expect([t.text(), t.buttons()]).toEqual(["Demande refusée", []]);
  });

  it("à trente amis, Accepter est éteint et dit comment faire de la place, Refuser reste", async () => {
    const t = stage({ ...FROM_HIM, friends: thirty });
    await answersIn();
    expect(t.buttons()).toEqual(["éteint Accepter", "Refuser"]);
    expect(t.note()).toMatch(/^Vous avez 30 amis\./);
  });

  it("à trente amis, Refuser ne porte pas la raison d'Accepter", async () => {
    const t = stage({ ...FROM_HIM, friends: thirty });
    await answersIn();
    const tag = (id: string) => new RegExp(`<button[^>]*data-testid="${id}"`).exec(t.html())?.[0];
    expect(tag("friend-accept")).toContain("aria-describedby");
    expect(tag("friend-refuse")).not.toContain("aria-describedby");
    const lost = stage(FROM_HIM);
    await answersIn();
    lost.press("friend-refuse");
    lost.then({ word: new Error("coupure") });
    await lost.answered();
    expect(lost.html()).toMatch(/<button[^>]*aria-describedby[^>]*data-testid="friend-refuse"/);
  });

  it("l'autre sans place : dit, la demande reste, on peut encore refuser", async () => {
    const t = stage(FROM_HIM);
    await answersIn();
    t.press("friend-accept");
    t.then({ word: { answered: "theyAreFull" } });
    await t.answered();
    expect(t.buttons()).toEqual(["éteint Accepter", "Refuser"]);
    expect(t.note()).toBe("Ragophe n’a plus de place pour un ami en ce moment.");
  });

  it("effacée entre-temps : elle le dit", async () => {
    const t = stage(FROM_HIM);
    await answersIn();
    t.press("friend-accept");
    t.then({ word: { answered: "none" }, page: {} });
    await t.answered();
    expect([t.text(), t.buttons()]).toEqual(["Cette demande n’existe plus.", []]);
  });

  it("perdue en route mais passée : la page relue fait foi, sans dire une panne", async () => {
    const t = stage(FROM_HIM);
    await answersIn();
    t.press("friend-refuse");
    t.then({ word: new Error("coupure"), page: {} });
    await t.answered();
    expect(t.buttons()).toEqual(["Demander en ami"]);
    expect(t.note()).toBe("");
  });
});
