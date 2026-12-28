import { createPlayer, humansBySlot, summarizeAbsence, withCrowd } from "@o27/core";
import type { HumanCard } from "@o27/core";
import type * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChatPanel } from "../ui/ChatPanel";
import { useFeeds } from "../ui/FeedsPanel";
import { createApi } from "./api";
import type { ChatLine } from "./chat";
import type { Community } from "./community";
import { humanCard } from "./human.fixture";
import { answersIn, mountLive } from "./liveHooks.fixture";
import { reportName } from "./nameReport";
import { forgetHiddenNames, hideName } from "./nameVeil";
import { SESSION_KEY } from "./session";
import { createStore } from "./store";
import { propsOf } from "../ui/heldHooks.fixture";
import { ChatLineItem } from "../ui/ChatLineItem";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

const START = 1_000_000;
const SPECIES = "Lycozoon abyssalis";
const VILAIN = { name: "Vilain", species: SPECIES };
const card: HumanCard = { ...humanCard(12), ...VILAIN };
const state = createPlayer(5, START, START);
const visit = {
  state: { ...state, crowd: withCrowd(state, { cards: [card] }).crowd },
  absence: summarizeAbsence(state, state),
};

function online(answers: Readonly<Record<string, object>>) {
  const items = new Map([[SESSION_KEY, JSON.stringify({ access: "A", refresh: "R" })]]);
  const replies = { ...answers };
  const api = createApi({
    former: false,
    ...{ url: "https://serveur.test", key: "k", now: () => START },
    fetch: ((input: string) =>
      Promise.resolve(Response.json(replies[input.split("/").at(-1) ?? ""] ?? {}))) as typeof fetch,
    storage: {
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, value) => items.set(key, value),
    },
  });
  const store = createStore({
    ...{ clock: () => START, storage: { getItem: () => null, setItem: () => undefined } },
    ...{ newSeed: () => 1, remote: api },
  });
  stop = store.start();
  const seen = () => humansBySlot(store.getState()).get(12);
  return { api, store, replies, seen };
}

let stop = (): void => undefined;
afterEach(() => {
  stop();
  forgetHiddenNames();
  vi.unstubAllGlobals();
});

describe("un nom signalé, de l'envoi au rechargement", () => {
  it("dès la réponse, la foule déjà là dit l'espèce, et les écrans sont prévenus", async () => {
    const t = online({ etat: visit, nom: { reported: "done", species: SPECIES } });
    await answersIn();
    expect(t.seen()).toMatchObject(VILAIN);
    const heard = vi.fn();
    t.store.subscribe(heard);
    const desk = { ask: t.api.community.playerName, store: t.store };
    expect(await reportName(desk, 12, "Vilain")).toBe("done");
    expect(t.seen()).toMatchObject({ name: SPECIES });
    expect(t.seen()).not.toHaveProperty("species");
    expect(heard).toHaveBeenCalled();
  });

  it("la visite d'après, qui porte encore le nom, ne le ramène pas", async () => {
    const t = online({ etat: visit, nom: { reported: "done", species: SPECIES } });
    await answersIn();
    await reportName({ ask: t.api.community.playerName, store: t.store }, 12, "Vilain");
    t.store.leave();
    t.store.back();
    await answersIn();
    expect(t.seen()?.name).toBe(SPECIES);
  });

  it("après un rechargement, la première visite le cache déjà, un ordre aussi", async () => {
    const t = online({
      etat: { ...visit, reportedNames: [VILAIN] },
      ordre: { ...visit, outcome: { ok: true } },
    });
    await answersIn();
    expect(t.seen()?.name).toBe(SPECIES);
    const reply = await t.api.sendOrder("un", { type: "harvest" } as never);
    expect(humansBySlot(reply.state).get(12)?.name).toBe(SPECIES);
  });
});

describe("ce qui est déjà ouvert à l'écran", () => {
  it("la discussion et les fils changent sans attendre leur prochaine lecture", async () => {
    const line: ChatLine = {
      ...{ id: 1, slot: 12, name: "Vilain", text: "Bonjour", at: START, mine: false },
      reported: false,
    };
    const attack = { attackerName: "Vilain", defenderName: "Otzi", helpers: [] };
    const community = {
      chat: () => Promise.resolve({ status: "done", messages: [line], hidden: [] }),
      feeds: () => Promise.resolve({ attacks: [attack], spies: [] }),
    } as unknown as Community;
    const chat = mountLive(ChatPanel, { lang: "fr" as const, community, now: START });
    const feeds = mountLive((on: boolean) => useFeeds(community, on), true);
    await answersIn();
    const told = () => propsOf(chat.tree(), ChatLineItem)?.line.name;
    const attacker = () =>
      (feeds.tree() as ReturnType<typeof useFeeds>).feeds?.attacks[0]?.attackerName;
    expect([told(), attacker()]).toEqual(["Vilain", "Vilain"]);
    hideName(VILAIN);
    expect([told(), attacker()]).toEqual([SPECIES, SPECIES]);
    const shown = () => propsOf(chat.tree(), ChatLineItem)?.line;
    const before = shown();
    chat.set({ lang: "fr", community, now: START + 250 });
    expect(shown()).toBe(before);
    chat.unmount();
    feeds.unmount();
  });
});
