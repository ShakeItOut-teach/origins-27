// Les héros (ADR 0135) passent par le serveur : ouvrir des coffres, placer, faire monter,
// dévorer. Le schéma du serveur borne chaque ordre ; le moteur partagé décide, le tirage d'un
// coffre vient de la graine de la partie, jamais du client.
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

describe("les coffres de héros passent par le serveur (ADR 0135)", () => {
  it("dès la naissance, les dix coffres d'arrivée s'ouvrent ; l'ordre rejoué ne rouvre rien", async () => {
    const { deps } = setup();
    const body = { orderId: id(1), order: { type: "openHeroChest", count: 10 } };
    const first = await handleOrder(deps, ALICE, body);
    expect(first).toMatchObject({ status: "done", outcome: { ok: true } });
    const opened = await heroes(deps);
    expect(opened).toMatchObject({ chests: 0, arrival: 0, opened: 10 });
    expect(Object.keys(opened.owned).length).toBeGreaterThanOrEqual(1);
    // Rejoué : la même réponse, rien de rouvert.
    expect(await handleOrder(deps, ALICE, body)).toMatchObject({ status: "done", replayed: true });
    expect(await heroes(deps)).toEqual(opened);
    // Plus de coffre : refusé, et le refus est gardé comme un ordre accepté.
    const again = { orderId: id(2), order: { type: "openHeroChest", count: 1 } };
    expect(await handleOrder(deps, ALICE, again)).toMatchObject({
      status: "done",
      outcome: { ok: false, error: "noChest" },
    });
  });

  it("deux ouvertures simultanées ouvrent deux coffres, pas un de plus", async () => {
    const { deps } = setup();
    await handleOrder(deps, ALICE, { orderId: id(1), order: { type: "openHeroChest", count: 1 } });
    await Promise.all([
      handleOrder(deps, ALICE, { orderId: id(2), order: { type: "openHeroChest", count: 1 } }),
      handleOrder(deps, ALICE, { orderId: id(3), order: { type: "openHeroChest", count: 1 } }),
    ]);
    expect(await heroes(deps)).toMatchObject({ chests: 7, opened: 3 });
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
});

describe("placer, monter, dévorer passent par le serveur", () => {
  const own = { level: 1, stars: 0, absorbed: 0 };

  it("placer un héros : refusé s'il n'est pas au joueur ou pas à sa place", async () => {
    const deps = await stored((state) => ({
      ...state,
      heroes: { ...state.heroes, owned: { "heros-limule": own, "heros-tiktaalik": own } },
    }));
    const assign = (n: number, slot: string, hero: string | null) =>
      handleOrder(deps, ALICE, { orderId: id(n), order: { type: "assignHero", slot, hero } });
    expect(await assign(1, "offense", "heros-limule")).toMatchObject({
      outcome: { ok: false, error: "wrongSlot" },
    });
    expect(await assign(2, "offense", "heros-mosasaure")).toMatchObject({
      outcome: { ok: false, error: "noHero" },
    });
    expect(await assign(3, "offense", "heros-tiktaalik")).toMatchObject({ outcome: { ok: true } });
    expect(await assign(4, "defense", "heros-limule")).toMatchObject({ outcome: { ok: true } });
    expect(await heroes(deps)).toMatchObject({
      offense: "heros-tiktaalik",
      defense: "heros-limule",
    });
  });

  it("monter et dévorer s'ouvrent avec les troupes ; l'ambre se paie, le dévoré disparaît", async () => {
    const shape = (tier: number) => (state: PlayerState) => ({
      ...state,
      tier,
      heroes: {
        ...state.heroes,
        amber: 100,
        owned: { "heros-limule": own, "heros-ammonite": own },
        defense: "heros-limule" as const,
      },
    });
    const early = await stored(shape(0));
    const level = { type: "levelUpHero", hero: "heros-limule" };
    expect(await handleOrder(early, ALICE, { orderId: id(1), order: level })).toMatchObject({
      outcome: { ok: false, error: "locked" },
    });
    const deps = await stored(shape(4));
    expect(await handleOrder(deps, ALICE, { orderId: id(1), order: level })).toMatchObject({
      outcome: { ok: true },
    });
    const devour = { type: "devourHero", eater: "heros-limule", eaten: "heros-ammonite" };
    expect(await handleOrder(deps, ALICE, { orderId: id(2), order: devour })).toMatchObject({
      outcome: { ok: true },
    });
    const after = await heroes(deps);
    expect(after.amber).toBe(100 - HEROES.rarities.common.amberPerLevel);
    expect(after.owned["heros-ammonite"]).toBeUndefined();
    expect(after.owned["heros-limule"]?.level).toBe(2);
    expect(after.owned["heros-limule"]?.absorbed).toBeGreaterThan(0);
  });
});
