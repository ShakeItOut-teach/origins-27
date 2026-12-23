// Les héros (ADR 0135) passent par le serveur : ouvrir des coffres, placer, faire monter,
// dévorer. Le schéma du serveur borne chaque ordre ; le moteur partagé décide. Ouverts avec leur
// écran (ADR 0139) : ouvrir et placer dès le palier 0, monter et dévorer au palier 4.
import { HEROES } from "@o27/data";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { createMemoryRepository } from "./memory";
import { handleOrder, handleState } from "./service";
import type { ServerDeps } from "./service";

const ALICE = "joueur-alice";
const START = 1_000_000;

function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

function setup() {
  const repo = createMemoryRepository();
  const deps: ServerDeps = {
    repo,
    clock: () => START + 60_000,
    newSeed: () => 42,
    seasonStart: START,
    worldSeed: 27,
  };
  return { deps, repo };
}

/** Une partie posée en base telle que `shape` la veut. */
async function stored(shape: (state: PlayerState) => PlayerState) {
  const { deps, repo } = setup();
  const start = await handleState(deps, ALICE);
  if (start.status !== "done") throw new Error("état attendu");
  const saved = await repo.load(ALICE);
  if (saved === null) throw new Error("partie attendue");
  await repo.commit({
    playerId: ALICE,
    expectedVersion: saved.version,
    state: JSON.stringify(shape(start.state)),
    order: null,
  });
  return deps;
}

async function heroes(deps: ServerDeps): Promise<PlayerState["heroes"]> {
  const seen = await handleState(deps, ALICE);
  if (seen.status !== "done") throw new Error("état attendu");
  return seen.state.heroes;
}

describe("les ordres des héros passent par le serveur (ADR 0135)", () => {
  const own = { level: 1, stars: 0, absorbed: 0 };
  const orders = [
    { type: "openHeroChest", count: 10 },
    { type: "assignHero", slot: "defense", hero: "heros-limule" },
    { type: "levelUpHero", hero: "heros-limule" },
    { type: "devourHero", eater: "heros-limule", eaten: "heros-ammonite" },
  ];

  it("ouvrir et placer sont acceptés dès le palier 0, et une ouverture rejouée n'ouvre rien de plus", async () => {
    const { deps } = setup();
    const body = { orderId: id(1), order: orders[0] };
    const opened = await handleOrder(deps, ALICE, body);
    expect(opened).toMatchObject({ status: "done", outcome: { ok: true } });
    const after = await heroes(deps);
    expect(after.chests).toBe(0);
    expect(Object.keys(after.owned).length).toBeGreaterThan(0);
    expect(await handleOrder(deps, ALICE, body)).toMatchObject({ status: "done", replayed: true });
    expect(await heroes(deps)).toEqual(after);
    // Placer un héros trouvé à une place qui le prend.
    const hero = Object.keys(after.owned)[0] ?? "";
    const slot =
      HEROES.heroes[hero as keyof typeof HEROES.heroes].role === "attack" ? "offense" : "defense";
    const place = { type: "assignHero", slot, hero };
    expect(await handleOrder(deps, ALICE, { orderId: id(2), order: place })).toMatchObject({
      status: "done",
      outcome: { ok: true },
    });
    expect((await heroes(deps))[slot]).toBe(hero);
  });

  it("monter et dévorer sont refusés avant le palier 4, acceptés ensuite ; le refus se rejoue", async () => {
    const shape = (tier: number) => (state: PlayerState) => ({
      ...state,
      tier,
      heroes: {
        ...state.heroes,
        amber: 10 ** 6,
        owned: { "heros-limule": own, "heros-ammonite": own },
      },
    });
    const young = await stored(shape(HEROES.growTier - 1));
    const before = await heroes(young);
    for (const [index, order] of orders.slice(2).entries()) {
      const body = { orderId: id(index + 1), order };
      const refused = { status: "done", outcome: { ok: false, error: "locked" } };
      expect(await handleOrder(young, ALICE, body)).toMatchObject(refused);
      expect(await handleOrder(young, ALICE, body)).toMatchObject({
        status: "done",
        replayed: true,
      });
    }
    expect(await heroes(young)).toEqual(before);
    const grown = await stored(shape(HEROES.growTier));
    for (const [index, order] of orders.slice(2).entries()) {
      expect(await handleOrder(grown, ALICE, { orderId: id(index + 1), order })).toMatchObject({
        status: "done",
        outcome: { ok: true },
      });
    }
    const after = await heroes(grown);
    expect(after.owned["heros-ammonite"]).toBeUndefined();
    expect(after.owned["heros-limule"]?.level).toBe(2);
  });

  it("le coffre de plus des tâches se garde en base (version 32) et s'ouvre plus généreux", async () => {
    const deps = await stored((state) => ({
      ...state,
      heroes: { ...state.heroes, chests: 1, arrival: 0, bonus: 1, opened: 20 },
    }));
    expect(await heroes(deps)).toMatchObject({ chests: 1, bonus: 1 });
    const body = { orderId: id(1), order: { type: "openHeroChest", count: 1 } };
    const reply = await handleOrder(deps, ALICE, body);
    if (reply.status !== "done" || !("outcome" in reply) || !reply.outcome.ok) {
      throw new Error("ouverture attendue");
    }
    const chest = reply.outcome.events.find((event) => event.type === "heroChestOpened");
    if (chest?.type !== "heroChestOpened") throw new Error("coffre attendu");
    expect(HEROES.bonusRankPercent[chest.rank]).toBeGreaterThan(0);
    const seen = await handleState(deps, ALICE);
    if (seen.status !== "done") throw new Error("état attendu");
    expect(seen.state.version).toBe(34);
    expect(seen.state.heroes).toMatchObject({ chests: 0, bonus: 0 });
    expect(seen.state.boosts).toBe(HEROES.chestRanks[chest.rank].boosts);
  });

  it("deux ouvertures simultanées n'ouvrent jamais plus de coffres que d'ordres acceptés", async () => {
    const { deps } = setup();
    const open = (n: number) =>
      handleOrder(deps, ALICE, { orderId: id(n), order: { type: "openHeroChest", count: 1 } });
    const replies = await Promise.all([open(1), open(2)]);
    const accepted = replies.filter(
      (reply) => reply.status === "done" && "outcome" in reply && reply.outcome.ok,
    ).length;
    expect(accepted).toBeGreaterThanOrEqual(1);
    expect(await heroes(deps)).toMatchObject({ chests: HEROES.arrivalChests - accepted });
  });

  it("le serveur refuse un ordre mal formé : trop de coffres, héros inconnu, champ en plus", async () => {
    const { deps } = setup();
    const invalid = [
      { type: "openHeroChest", count: HEROES.openAtOnce + 1 },
      { type: "openHeroChest", count: 1.5 },
      { type: "openHeroChest" },
      { type: "assignHero", slot: "offense", hero: "heros-dragon" },
      { type: "assignHero", slot: "milieu", hero: null },
      { type: "levelUpHero", hero: "heros-limule", level: 30 },
      { type: "devourHero", eater: "heros-limule" },
    ];
    for (const [index, order] of invalid.entries()) {
      expect(await handleOrder(deps, ALICE, { orderId: id(10 + index), order })).toEqual({
        status: "invalid",
      });
    }
  });

  it("une partie neuve écrite par le serveur a ses dix coffres d'arrivée, relus tels quels", async () => {
    const { deps } = setup();
    expect(await heroes(deps)).toMatchObject({
      chests: HEROES.arrivalChests,
      arrival: HEROES.arrivalChests,
      owned: {},
      offense: null,
      defense: null,
    });
  });
});
