import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  serializeState,
  stampPresence,
  summarizeAbsence,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ORDER_RECEIPTS, PLAIN_PORTRAIT } from "@o27/data";
import type { Order } from "@o27/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OrderReply } from "./orderQueue";
import { createStore } from "./store";

const SEASON = 1_800_000_000_000;
const START = SEASON + 10 * DAY_MS;
const KEPT = ORDER_RECEIPTS.keepDays * DAY_MS;
const RESENT = ORDER_RECEIPTS.resendDays * DAY_MS;
const RETRY = 3000;
const DOWN: Order = { type: "descend", zone: 0 };
const RISE: Order = { type: "migrate" };
const PORTRAIT: Order = { type: "choosePortrait", ...PLAIN_PORTRAIT };
const PLENTY = { sugar: 9_000 * MICRO, bricks: 9_000 * MICRO, proteins: 9_000 * MICRO };

const dweller: PlayerState = {
  ...createPlayer(7, SEASON, START, { worldSeed: 27, slot: 4 }),
  tier: 9,
  zone: 1,
  resources: PLENTY,
  nightStart: null,
  nextRaidAt: SEASON + 26 * DAY_MS,
};

function serverThatForgets(born: PlayerState) {
  const receipts = new Map<string, { readonly at: number; readonly reply: OrderReply }>();
  const played: string[] = [];
  const net: { cut: "nothing" | "replies" | "all" } = { cut: "nothing" };
  let state = stampPresence(born, born.now);
  let friendChests = 0;
  const carried = <T>(reply: T): Promise<T> =>
    net.cut === "nothing" ? Promise.resolve(reply) : Promise.reject(new Error("réseau coupé"));
  const awake = (): PlayerState => advance(state, Math.max(Date.now(), state.now)).state;
  return {
    net,
    played,
    zone: () => state.zone,
    change(more: Partial<PlayerState>) {
      state = { ...state, ...more };
    },
    owe(chests: number) {
      friendChests = chests;
    },
    remote: {
      sendOrder(id: string, order: Order): Promise<OrderReply> {
        if (net.cut === "all") return carried({ state, refused: true });
        const now = Date.now();
        for (const [known, { at }] of receipts) if (now - at > KEPT) receipts.delete(known);
        const already = receipts.get(id);
        if (already !== undefined) return carried({ ...already.reply, state });
        played.push(order.type);
        const before = awake();
        const result = applyOrder(before, order, before.now, { friendChests });
        state = stampPresence(result.ok ? result.state : before, before.now);
        const reply = { state, refused: !result.ok, ...(result.ok ? {} : { code: result.error }) };
        if (result.ok && order.type === "takeFriendChests") friendChests = 0;
        receipts.set(id, { at: now, reply });
        return carried(reply);
      },
      fetchState() {
        if (net.cut !== "nothing") return carried({ state, absence: null });
        const before = state;
        const after = awake();
        state = stampPresence(after, after.now);
        return carried({ state, absence: summarizeAbsence(after, before), friendChests });
      },
    },
  };
}

function setup(born: PlayerState = dweller) {
  const server = serverThatForgets(born);
  let made = 0;
  const store = createStore({
    clock: () => Date.now(),
    storage: { getItem: () => serializeState(born), setItem: () => undefined },
    newSeed: () => 7,
    newId: () => `ordre-${String((made += 1))}`,
    remote: server.remote,
  });
  const refusals: (string | null)[] = [];
  store.onRefused("descend", (_order, code) => {
    refusals.push(code);
    return true;
  });
  stops.push(store.start());
  return { server, store, refusals };
}

const stops: (() => void)[] = [];

const soon = () => vi.advanceTimersByTimeAsync(10);
const asleepFor = async (ms: number): Promise<void> => {
  vi.setSystemTime(Date.now() + ms);
  await vi.advanceTimersByTimeAsync(RETRY);
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
});
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  vi.useRealTimers();
});

describe("une page endormie avec un ordre resté sans réponse (ADR 0267, B-05)", () => {
  it("une descente jouée dont la réponse s'est perdue n'est pas dite refusée, et la zone est celle du serveur", async () => {
    const { server, store, refusals } = setup();
    await soon();
    server.net.cut = "replies";
    store.send(DOWN);
    await soon();
    expect(server.played).toEqual(["descend"]);
    server.net.cut = "nothing";
    await asleepFor(8 * DAY_MS);
    expect(server.played).toEqual(["descend"]);
    expect(refusals).toEqual([]);
    expect(store.isSettled()).toBe(true);
    expect([server.zone(), store.getState().zone]).toEqual([0, 0]);
  });

  it("une descente jamais arrivée non plus : la zone revient à celle du serveur", async () => {
    const { server, store, refusals } = setup();
    await soon();
    server.net.cut = "all";
    store.send(DOWN);
    await soon();
    expect(store.getState().zone).toBe(0);
    server.net.cut = "nothing";
    await asleepFor(8 * DAY_MS);
    expect(server.played).toEqual([]);
    expect(refusals).toEqual([]);
    expect([server.zone(), store.getState().zone]).toEqual([1, 1]);
  });

  it("la partie relue après un ordre abandonné raconte l'absence", async () => {
    const start = createPlayer(7, SEASON, START);
    const builder: PlayerState = {
      ...{ ...start, tier: 1, resources: { ...start.resources, sugar: 40 * MICRO } },
      counters: { ...start.counters, harvests: 10 },
    };
    const { server, store } = setup(builder);
    await soon();
    server.net.cut = "replies";
    expect(store.send({ type: "build", organelle: "mitochondrion" }).ok).toBe(true);
    await soon();
    server.net.cut = "nothing";
    await asleepFor(8 * DAY_MS);
    expect(server.played).toEqual(["build"]);
    expect(store.getAbsence()?.constructionsDone).toEqual([
      { organelle: "mitochondrion", level: 1 },
    ]);
  });

  it("une prise de coffres d'ami repart même après huit jours", async () => {
    const { server, store } = setup();
    server.owe(2);
    await soon();
    server.net.cut = "all";
    const taken = store.takeFriendChests();
    await soon();
    server.net.cut = "nothing";
    await asleepFor(8 * DAY_MS);
    expect(server.played).toEqual(["takeFriendChests"]);
    expect(await taken).toBe(true);
  });

  it("tant que sa ligne est gardée, l'ordre repart, et la première réponse revient", async () => {
    const { server, store, refusals } = setup();
    await soon();
    server.change({ shieldUntil: 0, nextRaidAt: START + 60_000 });
    server.net.cut = "replies";
    store.send(DOWN);
    await soon();
    server.net.cut = "nothing";
    await asleepFor(RESENT - 2 * RETRY);
    expect(server.played).toEqual(["descend"]);
    expect(refusals).toEqual(["underAttack"]);
  });

  it("l'ordre lié au perdu ne part pas, le suivant part", async () => {
    const { server, store } = setup();
    await soon();
    server.net.cut = "replies";
    for (const order of [DOWN, RISE, PORTRAIT]) expect(store.send(order).ok).toBe(true);
    await soon();
    server.net.cut = "nothing";
    await asleepFor(8 * DAY_MS);
    expect(server.played).toEqual(["descend", "choosePortrait"]);
  });

  it("toujours sans réseau au réveil, elle redemande la partie, jamais l'ordre", async () => {
    const { server, store, refusals } = setup();
    await soon();
    server.net.cut = "replies";
    store.send(DOWN);
    await soon();
    await asleepFor(8 * DAY_MS);
    await vi.advanceTimersByTimeAsync(RETRY);
    expect(store.isSettled()).toBe(true);
    expect(store.isSilent()).toBe(true);
    server.net.cut = "nothing";
    await vi.advanceTimersByTimeAsync(RETRY);
    expect(store.isSilent()).toBe(false);
    expect(server.played).toEqual(["descend"]);
    expect(refusals).toEqual([]);
    expect(store.getState().zone).toBe(0);
  });
});
