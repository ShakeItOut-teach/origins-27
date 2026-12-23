import { deserializeState, worthTelling } from "@o27/core";
import { describe, expect, it } from "vitest";
import { createMemoryRepository } from "./memory";
import { handleOrder, handleState } from "./service";
import type { ServerDeps } from "./service";

const ALICE = "joueur-alice";
const START = 1_000_000;
const HOUR = 3_600_000;

function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

function setup() {
  const repo = createMemoryRepository();
  const time = { now: START + 60_000 };
  const deps: ServerDeps = {
    repo,
    clock: () => time.now,
    newSeed: () => 42,
    seasonStart: START,
    worldSeed: 27,
  };
  return { deps, time, repo };
}

async function stored(repo: ReturnType<typeof createMemoryRepository>) {
  const found = await repo.load(ALICE);
  if (found === null) throw new Error("partie attendue");
  return deserializeState(found.state);
}

describe("le cliché de présence, posé par le joueur lui-même", () => {
  it("un ordre, accepté ou refusé, dit que le joueur était là", async () => {
    const { deps, time, repo } = setup();
    const tap = await handleOrder(deps, ALICE, {
      orderId: id(1),
      order: { type: "harvest", taps: 1 },
    });
    expect(tap).toMatchObject({ status: "done", outcome: { ok: true } });
    const first = await stored(repo);
    expect(first.presence).toEqual({
      at: time.now,
      resources: first.resources,
      organelles: first.organelles,
      tier: first.tier,
    });

    time.now += HOUR;
    const refused = await handleOrder(deps, ALICE, {
      orderId: id(2),
      order: { type: "build", organelle: "cilia" },
    });
    expect(refused).toMatchObject({ status: "done", outcome: { ok: false } });
    expect((await stored(repo)).presence?.at).toBe(time.now);

    // Un ordre rejoué n'écrit rien : le cliché ne bouge pas.
    time.now += HOUR;
    await handleOrder(deps, ALICE, {
      orderId: id(2),
      order: { type: "build", organelle: "cilia" },
    });
    expect((await stored(repo)).presence?.at).toBe(time.now - HOUR);
  });

  it("une visite raconte depuis le cliché, puis le repose ; la suivante n'a plus rien à dire", async () => {
    const { deps, time, repo } = setup();
    for (let n = 1; n <= 10; n += 1) {
      time.now += 200;
      await handleOrder(deps, ALICE, { orderId: id(n), order: { type: "harvest", taps: 1 } });
    }
    const build = await handleOrder(deps, ALICE, {
      orderId: id(11),
      order: { type: "build", organelle: "mitochondrion" },
    });
    expect(build).toMatchObject({ status: "done", outcome: { ok: true } });
    const ordered = time.now;

    time.now += 8 * HOUR;
    const back = await handleState(deps, ALICE);
    if (back.status !== "done") throw new Error("état attendu");
    expect(back.absence.since).toBe(ordered);
    expect(back.absence.elapsedMs).toBe(8 * HOUR);
    expect(back.absence.constructionsDone).toEqual([{ organelle: "mitochondrion", level: 1 }]);
    expect(back.absence.gained.sugar).toBeGreaterThan(0);
    expect(worthTelling(back.absence)).toBe(true);
    expect((await stored(repo)).presence?.at).toBe(time.now);

    // Vu sur un appareil, le bilan ne revient pas sur un autre.
    time.now += 1000;
    const again = await handleState(deps, ALICE);
    if (again.status !== "done") throw new Error("état attendu");
    expect(again.absence.since).toBe(time.now - 1000);
    expect(again.absence.constructionsDone).toEqual([]);
    expect(worthTelling(again.absence)).toBe(false);
  });

  it("une partie d'avant le cliché raconte depuis l'état chargé", async () => {
    const { deps, time, repo } = setup();
    await handleOrder(deps, ALICE, { orderId: id(1), order: { type: "harvest", taps: 1 } });
    const found = await repo.load(ALICE);
    if (found === null) throw new Error("partie attendue");
    // La même partie, écrite par un serveur d'avant : sans cliché.
    const raw = JSON.parse(found.state) as Record<string, unknown>;
    const old = JSON.stringify({
      ...raw,
      presence: undefined,
      expedition: null,
      hunt: null,
      raid: null,
      version: 20,
    });
    await repo.commit({
      playerId: ALICE,
      expectedVersion: found.version,
      state: old,
      order: null,
    });
    const loadedAt = time.now;
    time.now += HOUR;
    const back = await handleState(deps, ALICE);
    if (back.status !== "done") throw new Error("état attendu");
    expect(back.absence.since).toBe(loadedAt);
    expect((await stored(repo)).presence?.at).toBe(time.now);
  });
});
