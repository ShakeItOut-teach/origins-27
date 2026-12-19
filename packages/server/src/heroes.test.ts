// Les héros (ADR 0135) passent par le serveur : ouvrir des coffres, placer, faire monter,
// dévorer. Le schéma du serveur borne chaque ordre ; le moteur partagé décide. Tant que l'écran
// n'existe pas, ces ordres attendent dans UNOPENED_ORDERS (ADR 0077) : le serveur les refuse.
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

  it("tant que l'écran n'existe pas, le serveur les refuse à tous, même riches ; le refus se rejoue", async () => {
    // Un tricheur qui écrit directement au serveur n'en tire rien (ADR 0077) : pas d'aperçu ici.
    const deps = await stored((state) => ({
      ...state,
      tier: 12,
      heroes: {
        ...state.heroes,
        amber: 10 ** 6,
        owned: { "heros-limule": own, "heros-ammonite": own },
      },
    }));
    const before = await heroes(deps);
    for (const [index, order] of orders.entries()) {
      const body = { orderId: id(index + 1), order };
      const refused = { status: "done", outcome: { ok: false, error: "locked" } };
      expect(await handleOrder(deps, ALICE, body)).toMatchObject(refused);
      expect(await handleOrder(deps, ALICE, body)).toMatchObject({
        status: "done",
        replayed: true,
      });
    }
    expect(await heroes(deps)).toEqual(before);
  });

  it("deux ouvertures simultanées sont refusées toutes les deux, les coffres restent", async () => {
    const { deps } = setup();
    const open = (n: number) =>
      handleOrder(deps, ALICE, { orderId: id(n), order: { type: "openHeroChest", count: 1 } });
    const replies = await Promise.all([open(1), open(2)]);
    expect(replies.map((reply) => reply.status)).toEqual(["done", "done"]);
    expect(await heroes(deps)).toMatchObject({ chests: HEROES.arrivalChests, opened: 0 });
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
