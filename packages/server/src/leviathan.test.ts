import { DAY_MS, ZONE_COUNT, firstSortie, oceanEvents, partyOf, serializeState } from "@o27/core";
import type { PlayerState, ZoneEvent } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createMemoryRepository } from "./memory";
import { handleOrder, handleState } from "./service";
import type { ServerDeps } from "./service";

const ALICE = "joueur-alice";
const START = 1_800_000_000_000;
const HOUR = 3_600_000;

function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

function firstLeviathan(): ZoneEvent {
  for (let at = START + 9 * DAY_MS; at < START + 20 * DAY_MS; at += HOUR) {
    const event = oceanEvents(27, at).find((entry) => entry.kind === "leviathan");
    if (event !== undefined && event.startsAt > START + 9 * DAY_MS) return event;
  }
  throw new Error("Léviathan attendu");
}

async function world(event: ZoneEvent) {
  const repo = createMemoryRepository();
  const time = { now: event.startsAt + 60_000 };
  const deps: ServerDeps = {
    repo,
    clock: () => time.now,
    newSeed: () => 42,
    seasonStart: START,
    worldSeed: 27,
  };
  const start = await handleState(deps, ALICE);
  const stored = await repo.load(ALICE);
  if (start.status !== "done" || stored === null) throw new Error("partie attendue");
  const state: PlayerState = {
    ...start.state,
    tier: 9,
    zone: ZONE_COUNT - 1,
    energy: BALANCE.energy.max,
    troops: partyOf({ toxic: 400 }),
    nextRaidAt: time.now + 20 * DAY_MS,
  };
  await repo.commit({
    playerId: ALICE,
    expectedVersion: stored.version,
    state: serializeState(state),
    order: null,
  });
  return { deps, time };
}

describe("un Léviathan vaincu ne se rechasse pas sous une autre écriture (B-01)", () => {
  it("l'identifiant exact est accepté une fois, les autres écritures jamais", async () => {
    const event = firstLeviathan();
    const { deps, time } = await world(event);
    const hunt = async (order: number, name: string) => {
      const reply = await handleOrder(deps, ALICE, {
        orderId: id(order),
        order: { type: "huntLeviathan", event: name, party: partyOf({ toxic: 200 }) },
      });
      if (reply.status !== "done") throw new Error(`réponse attendue : ${reply.status}`);
      return reply;
    };
    const [prefix, column, row, cycle] = event.id.split(":");
    const alias = [prefix, column, row, `0${String(cycle)}`].join(":");
    const early = await hunt(1, alias);
    expect(early.outcome).toEqual({ ok: false, error: "unknownEvent" });
    expect(early.state.sorties).toEqual([]);

    const sent = await hunt(2, event.id);
    expect(sent.outcome.ok).toBe(true);
    time.now = firstSortie(sent.state, "hunt")?.returnsAt ?? 0;
    expect(time.now).toBeLessThan(event.endsAt);
    const home = await handleState(deps, ALICE);
    if (home.status !== "done") throw new Error("état attendu");
    const chests = home.state.chests.filter((chest) => chest.kind === "leviathan");
    expect(chests).toHaveLength(1);

    expect((await hunt(3, event.id)).outcome).toEqual({ ok: false, error: "placeResting" });
    const again = await hunt(4, alias);
    expect(again.outcome).toEqual({ ok: false, error: "unknownEvent" });
    expect(again.state.energy).toBe(home.state.energy);
    expect(again.state.troops).toEqual(home.state.troops);
  });
});
