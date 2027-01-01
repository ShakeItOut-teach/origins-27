import { HEROES } from "@o27/data";
import { SAVE_VERSION, drawQuests, partyOf, visiblePrey, boostsKept } from "@o27/core";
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
async function storedIn(shape: (state: PlayerState) => object) {
  const { deps, repo } = setup();
  const start = await handleState(deps, ALICE);
  if (start.status !== "done") throw new Error("état attendu");
  const saved = await repo.load(ALICE);
  if (saved === null) throw new Error("partie attendue");
  await repo.commit({
    playerId: ALICE,
    expectedVersion: saved.version,
    state: JSON.stringify(
      shape({
        ...start.state,
        tier: HEROES.growTier,
        organelles: { ...start.state.organelles, symbiosome: 1 },
      }),
    ),
    order: null,
  });
  return { deps, repo };
}

async function stored(shape: (state: PlayerState) => PlayerState): Promise<ServerDeps> {
  return (await storedIn(shape)).deps;
}

async function heroes(deps: ServerDeps): Promise<PlayerState["heroes"]> {
  const seen = await handleState(deps, ALICE);
  if (seen.status !== "done") throw new Error("état attendu");
  return seen.state.heroes;
}

describe("les ordres des héros passent par le serveur (ADR 0135)", () => {
  const own = { level: 1, stars: 0, experience: 0 };
  const orders = [
    { type: "openHeroChest", count: 10 },
    { type: "assignHero", slot: "defense", hero: "heros-limule" },
    { type: "starUpHero", hero: "heros-limule" },
    { type: "devourHero", eater: "heros-megalodon", eaten: "heros-limule" },
  ];

  it("ouvrir et placer attendent la maison des héros (ADR 0279), et une ouverture rejouée n'ouvre rien de plus", async () => {
    const body = { orderId: id(1), order: orders[0] };
    expect(await handleOrder(setup().deps, ALICE, body)).toMatchObject({
      outcome: { ok: false, error: "locked" },
    });
    const deps = await stored((state) => state);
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

  it("choisi au moment d'envoyer : il mène ce départ, sa garde reste vide, et le suivant part sans héros (ADR 0208)", async () => {
    const [first, second] = visiblePrey(27, 4).map((prey) => prey.id);
    const deps = await stored((state) => ({
      ...state,
      ...{ tier: 9, slot: 4, energy: 10, troops: partyOf({ hunter: 80 }) },
      heroes: {
        ...state.heroes,
        owned: { "heros-limule": own, "heros-tiktaalik": own },
        ...{ offense: "heros-limule", defense: "heros-tiktaalik" },
      },
    }));
    const party = partyOf({ hunter: 20 });
    const send = (n: number, order: object) => handleOrder(deps, ALICE, { orderId: id(n), order });
    const accepted = { status: "done", outcome: { ok: true } };
    const pick = { type: "assignHero", slot: "offense", hero: "heros-tiktaalik" };
    expect(await send(1, pick)).toMatchObject(accepted);
    expect(await send(2, { type: "sendHunt", prey: first, party })).toMatchObject(accepted);
    expect(await send(3, { type: "sendHunt", prey: second, party })).toMatchObject(accepted);
    const seen = await handleState(deps, ALICE);
    if (seen.status !== "done") throw new Error("état attendu");
    expect(seen.state.heroes).toMatchObject({ offense: "heros-tiktaalik", defense: null });
    expect(seen.state.sorties.map((sortie) => ("leader" in sortie ? sortie.leader : null))).toEqual(
      ["heros-tiktaalik", null],
    );
  });

  it("étoiler et dévorer sont refusés avant le palier 4, acceptés ensuite ; le refus se rejoue", async () => {
    const shape = (tier: number) => (state: PlayerState) => ({
      ...state,
      tier,
      heroes: {
        ...state.heroes,
        amber: 10 ** 6,
        cells: { ...state.heroes.cells, "heros-limule": HEROES.rarities.common.cells },
        owned: { "heros-limule": { ...own, level: 9 }, "heros-megalodon": own },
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
    expect(after.owned["heros-limule"]).toEqual(own);
    expect(after.owned["heros-megalodon"]?.level).toBe(4);
    expect(after.cells["heros-limule"]).toBe(0);
    expect(after.amber).toBe(10 ** 6 - HEROES.rarities.common.amberPerStar);
  });

  it("un site resté ouvert qui fait encore monter un héros à l'ambre est refusé, et rien n'est écrit (C-16)", async () => {
    const deps = await stored((state) => ({
      ...state,
      tier: HEROES.growTier,
      heroes: { ...state.heroes, amber: 10 ** 6, owned: { "heros-limule": own } },
    }));
    const before = await heroes(deps);
    const order = { type: "levelUpHero", hero: "heros-limule" };
    expect(await handleOrder(deps, ALICE, { orderId: id(1), order })).toEqual({
      status: "invalid",
    });
    expect(await heroes(deps)).toEqual(before);
  });

  it("deux envois simultanés de la même étoile ne la paient qu'une fois", async () => {
    const { cells, amberPerStar: amber } = HEROES.rarities.common;
    const deps = await stored((state) => ({
      ...state,
      tier: HEROES.growTier,
      heroes: {
        ...state.heroes,
        amber,
        cells: { ...state.heroes.cells, "heros-limule": cells },
        owned: { "heros-limule": own },
      },
    }));
    const star = (n: number) =>
      handleOrder(deps, ALICE, {
        orderId: id(n),
        order: { type: "starUpHero", hero: "heros-limule" },
      });
    await Promise.all([star(1), star(2)]);
    expect(await heroes(deps)).toMatchObject({
      amber: 0,
      cells: { "heros-limule": 0 },
      owned: { "heros-limule": { stars: 1 } },
    });
  });

  it("le coffre de plus des tâches se garde en base (version 32) et s'ouvre plus généreux", async () => {
    const deps = await stored((state) => ({
      ...state,
      ...{ boostMs: 0, startBoostMs: 0 },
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
    expect(seen.state.version).toBe(SAVE_VERSION);
    expect(seen.state.heroes).toMatchObject({ chests: 0, bonus: 0 });
    expect(boostsKept(seen.state)).toBe(HEROES.chestRanks[chest.rank].boosts);
  });

  it("toucher le coffre d'une quête, deux ordres de suite : ses ressources puis son coffre de héros, un double envoi ne donne rien de plus (ADR 0177)", async () => {
    const deps = await stored((state) => {
      const drawn = drawQuests({ ...state, tier: 4 }, 0);
      const items = drawn.items.map((quest, index) =>
        index === 0 ? { ...quest, progress: quest.target } : quest,
      );
      return {
        ...state,
        tier: 4,
        quests: { ...drawn, items },
        heroes: { ...state.heroes, chests: 0, arrival: 0 },
      };
    });
    const send = async (n: number, order: unknown): Promise<boolean> => {
      const reply = await handleOrder(deps, ALICE, { orderId: id(n), order });
      return reply.status === "done" && "outcome" in reply && reply.outcome.ok;
    };
    const purse = async (): Promise<Pick<PlayerState, "resources" | "energy">> => {
      const seen = await handleState(deps, ALICE);
      if (seen.status !== "done") throw new Error("état attendu");
      return { resources: seen.state.resources, energy: seen.state.energy };
    };
    const total = ({ resources, energy }: Awaited<ReturnType<typeof purse>>): number =>
      resources.sugar + resources.bricks + resources.proteins + energy;
    const claim = { type: "claimQuest", index: 0 };
    const open = { type: "openHeroChest", count: 1 };
    const before = await purse();
    expect(await send(1, claim)).toBe(true);
    const paid = await purse();
    expect(total(paid)).toBeGreaterThan(total(before));
    expect((await heroes(deps)).chests).toBe(1);
    expect(await send(2, open)).toBe(true);
    const after = await heroes(deps);
    expect(after).toMatchObject({ chests: 0, opened: 1 });
    expect([await send(3, claim), await send(4, open)]).toEqual([false, false]);
    expect(await heroes(deps)).toEqual(after);
    expect(await purse()).toEqual(paid);
  });

  it("une partie de la version 36, son compteur encore en base, ouvre son 25e coffre garanti (ADR 0175, C-16)", async () => {
    const { arrivalChests, guaranteedEvery } = HEROES;
    const { repo, deps } = await storedIn((state) => ({
      ...state,
      version: 36,
      heroes: {
        ...state.heroes,
        chests: 1,
        arrival: 0,
        opened: arrivalChests + guaranteedEvery - 1,
        sinceGuaranteed: 3,
      },
    }));
    const body = { orderId: id(1), order: { type: "openHeroChest", count: 1 } };
    const reply = await handleOrder(deps, ALICE, body);
    if (reply.status !== "done" || !("outcome" in reply) || !reply.outcome.ok) {
      throw new Error("ouverture attendue");
    }
    const chest = reply.outcome.events.find((event) => event.type === "heroChestOpened");
    if (chest?.type !== "heroChestOpened") throw new Error("coffre attendu");
    expect(chest).toMatchObject({ cells: 0, guaranteed: false });
    expect(HEROES.heroes[chest.hero].rarity).not.toBe("common");
    expect(await handleOrder(deps, ALICE, body)).toMatchObject({ status: "done", replayed: true });
    const saved = String((await repo.load(ALICE))?.state);
    expect(saved).toContain(`"version":${String(SAVE_VERSION)}`);
    expect(saved).toContain(`"opened":${String(arrivalChests + guaranteedEvery)}`);
    expect(saved).not.toContain("sinceGuaranteed");
  });

  it("deux ouvertures simultanées n'ouvrent jamais plus de coffres que d'ordres acceptés", async () => {
    const deps = await stored((state) => state);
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
      { type: "starUpHero", hero: "heros-limule", stars: 5 },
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
