import { DAY_MS, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ORDER_RECEIPTS, PLAIN_PORTRAIT } from "@o27/data";
import type { Order } from "@o27/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { queueOf } from "./orderQueue";

const START = 1_000_000;
const KEPT = ORDER_RECEIPTS.keepDays * DAY_MS;
const RESENT = ORDER_RECEIPTS.resendDays * DAY_MS;
const RETRY = 3000;
const OPEN: Order = { type: "openHeroChest", count: 1 };
const CLAIM: Order = { type: "claimQuest", index: 0 };
const PORTRAIT: Order = { type: "choosePortrait", ...PLAIN_PORTRAIT };

const born = createPlayer(1, START, START);

function serverThatForgets() {
  const receipts = new Map<string, number>();
  const played: string[] = [];
  let cut = false;
  let reads = 0;
  const lost = () => Promise.reject(new Error("réseau coupé"));
  return {
    played,
    reads: () => reads,
    cutReplies: (next: boolean) => {
      cut = next;
    },
    remote: {
      sendOrder(id: string, order: Order) {
        const now = Date.now();
        for (const [known, at] of receipts) if (now - at > KEPT) receipts.delete(known);
        if (!receipts.has(id)) {
          receipts.set(id, now);
          played.push(order.type);
        }
        return cut ? lost() : Promise.resolve({ state: born, refused: false });
      },
      fetchState() {
        reads += 1;
        return cut ? lost() : Promise.resolve({ state: born });
      },
    },
  };
}

function setup() {
  const server = serverThatForgets();
  const adopted: PlayerState[] = [];
  let made = 0;
  const queue = queueOf(
    {
      remote: server.remote,
      clock: () => Date.now(),
      newId: () => `ordre-${String((made += 1))}`,
    },
    (state) => adopted.push(state),
  );
  if (queue === null) throw new Error("la file manque");
  return { server, queue, adopted };
}

const asleepFor = async (ms: number): Promise<void> => {
  vi.setSystemTime(Date.now() + ms);
  await vi.advanceTimersByTimeAsync(RETRY);
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
});
afterEach(() => {
  vi.useRealTimers();
});

describe("une page endormie avec un ordre resté sans réponse (ADR 0267, B-05)", () => {
  it("réveillée huit jours plus tard, elle ne le renvoie pas : il ne compte pas deux fois", async () => {
    const { server, queue, adopted } = setup();
    server.cutReplies(true);
    const answer = queue.ask(OPEN);
    await vi.advanceTimersByTimeAsync(10);
    expect(server.played).toEqual(["openHeroChest"]);
    server.cutReplies(false);
    await asleepFor(8 * DAY_MS);
    expect(server.played).toEqual(["openHeroChest"]);
    expect(await answer).toBe(false);
    expect(server.reads()).toBe(1);
    expect(adopted).toHaveLength(1);
    expect(queue.busy()).toBe(false);
  });

  it("tant que sa ligne est gardée, elle le renvoie, et la première réponse revient", async () => {
    const { server, queue } = setup();
    server.cutReplies(true);
    const answer = queue.ask(OPEN);
    await vi.advanceTimersByTimeAsync(10);
    server.cutReplies(false);
    await asleepFor(RESENT - 2 * RETRY);
    expect(server.played).toEqual(["openHeroChest"]);
    expect(await answer).toBe(true);
    expect(server.reads()).toBe(0);
  });

  it("l'ordre lié au perdu ne part pas, le suivant part", async () => {
    const { server, queue } = setup();
    server.cutReplies(true);
    queue.forward(CLAIM);
    queue.forward(OPEN, true);
    queue.forward(PORTRAIT);
    await vi.advanceTimersByTimeAsync(10);
    server.cutReplies(false);
    await asleepFor(8 * DAY_MS);
    expect(server.played).toEqual(["claimQuest", "choosePortrait"]);
  });

  it("toujours sans réseau au réveil, elle redemande la partie, jamais l'ordre", async () => {
    const { server, queue } = setup();
    server.cutReplies(true);
    queue.forward(OPEN);
    await vi.advanceTimersByTimeAsync(10);
    await asleepFor(8 * DAY_MS);
    await vi.advanceTimersByTimeAsync(RETRY);
    expect(server.reads()).toBe(2);
    expect(queue.busy()).toBe(true);
    server.cutReplies(false);
    await vi.advanceTimersByTimeAsync(RETRY);
    expect(queue.busy()).toBe(false);
    expect(server.played).toEqual(["openHeroChest"]);
  });
});
