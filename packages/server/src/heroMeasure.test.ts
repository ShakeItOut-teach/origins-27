// La mesure des héros (règle C-17, ADR 0135) : ce que les joueurs gagnent et font de leurs héros,
// sans les nommer. Notée après la réponse par `noter_heros_lot`, en un seul appel, jamais pour un
// ordre refusé ou rejoué.
import { advance, createPlayer, serializeState } from "@o27/core";
import type { GameEvent, PlayerState } from "@o27/core";
import { CHEST_RANKS, HEROES, HERO_RARITIES } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  HERO_RESEARCH,
  heroMeasures,
  rankMeasure,
  rarityMeasure,
  researchMeasure,
} from "./heroMeasure";
import { ORDER_ID, START, setup } from "./router-setup";
import type { OrderReply } from "./service";

const AT = START + 3 * 86_400_000;

function done(events: GameEvent[], replayed = false): OrderReply {
  const state = createPlayer(42, START, AT, { worldSeed: 27, slot: 0 });
  return {
    status: "done",
    outcome: { ok: true, events },
    state,
    ...(replayed ? { replayed: true as const } : {}),
  };
}

const body = (order: object) => ({ orderId: ORDER_ID, order });

describe("la mesure des héros", () => {
  it("coffres gagnés et ouverts, raretés obtenues, ambre gagnée et payée", () => {
    const events: GameEvent[] = [
      { type: "heroChestsEarned", at: AT, count: 2 },
      {
        type: "heroChestOpened",
        at: AT,
        hero: "heros-limule",
        cells: 0,
        arrival: true,
        guaranteed: false,
        rank: "standard",
        boosts: 1,
        gathered: 0,
      },
      { type: "heroGained", at: AT, hero: "heros-limule", stars: 0, amber: 0 },
      {
        type: "heroChestOpened",
        at: AT,
        hero: "heros-mosasaure",
        cells: 3,
        arrival: false,
        guaranteed: false,
        rank: "precious",
        boosts: 3,
        gathered: 0,
      },
      { type: "heroGained", at: AT, hero: "heros-tiktaalik", stars: 0, amber: 0 },
      { type: "heroLeveled", at: AT, hero: "heros-limule", level: 2, amber: 10 },
      {
        type: "huntReturned",
        at: AT,
        prey: "h:1:1",
        won: true,
        gained: 0,
        lost: 0,
        losses: 0,
        cancelled: false,
      },
    ];
    expect(heroMeasures(body({ type: "harvest", taps: 1 }), done(events))).toEqual([
      { measure: "chests:earned", amount: 2 },
      { measure: "chests:opened", amount: 2 },
      { measure: "rank:standard", amount: 1 },
      { measure: "rank:precious", amount: 1 },
      { measure: "boosts:chests", amount: 4 },
      { measure: "hero:common", amount: 1 },
      { measure: "hero:uncommon", amount: 1 },
      { measure: "amber:earned", amount: 5 },
      { measure: "amber:spent", amount: 10 },
    ]);
  });

  it("un héros mis à une place compte ; une place vidée, un refus ou un ordre rejoué, non", () => {
    const placed = body({ type: "assignHero", slot: "defense", hero: "heros-limule" });
    expect(heroMeasures(placed, done([]))).toEqual([{ measure: "hero:placed", amount: 1 }]);
    const emptied = body({ type: "assignHero", slot: "defense", hero: null });
    expect(heroMeasures(emptied, done([]))).toEqual([]);
    expect(heroMeasures(placed, done([], true))).toEqual([]);
    const state = createPlayer(42, START, AT, { worldSeed: 27, slot: 0 });
    const refused: OrderReply = {
      status: "done",
      outcome: { ok: false, error: "locked" },
      state,
    };
    expect(heroMeasures(placed, refused)).toEqual([]);
    expect(heroMeasures(placed, { status: "invalid" })).toEqual([]);
  });

  it("une des trois recherches des héros lancée compte ; une autre recherche, non (ADR 0145)", () => {
    expect(HERO_RESEARCH).toEqual(["ferocity", "rampart", "current"]);
    for (const evolution of HERO_RESEARCH) {
      const started = body({ type: "research", evolution });
      expect(heroMeasures(started, done([]))).toEqual([
        { measure: researchMeasure(evolution), amount: 1 },
      ]);
      expect(heroMeasures(started, done([], true))).toEqual([]);
    }
    expect(heroMeasures(body({ type: "research", evolution: "venom" }), done([]))).toEqual([]);
  });

  it("chaque nom possible passe le contrôle de la base (`noter_heros_lot`)", () => {
    // La même forme que la contrainte de `mesures_heros` (migration 20261219000001).
    const shape = /^[a-zA-Z]{1,20}(:[a-zA-Z]{1,20}){0,2}$/;
    const names = [
      "chests:earned",
      "chests:opened",
      "hero:placed",
      "amber:earned",
      "amber:spent",
      "boosts:chests",
      ...HERO_RARITIES.map(rarityMeasure),
      ...CHEST_RANKS.map(rankMeasure),
      ...HERO_RESEARCH.map(researchMeasure),
    ];
    for (const name of names) expect(name, name).toMatch(shape);
    // Toutes ensemble tiennent dans un lot de `noter_heros_lot`, qui en refuse plus de 40.
    expect(names.length).toBeLessThanOrEqual(40);
  });
});

describe("la mesure des héros passe par le serveur", () => {
  /** Un joueur du palier 4 dont la première tâche du jour est faite, pas encore réclamée. */
  function ready(now: number): unknown {
    const base = createPlayer(42, START, START, { worldSeed: 27, slot: 0 });
    const started = advance({ ...base, tier: 4 }, now).state;
    const items = started.quests?.items ?? [];
    const first = items[0];
    if (first === undefined) throw new Error("quête attendue");
    const state: PlayerState = {
      ...started,
      quests: {
        day: started.quests?.day ?? 0,
        items: [{ ...first, progress: first.target }, ...items.slice(1)],
      },
    };
    return JSON.parse(serializeState(state)) as unknown;
  }

  it("une tâche réclamée note son coffre de héros, une seule fois", async () => {
    const t = setup();
    t.time.now = AT;
    t.states.set("joueur-1", { etat: ready(AT), version: 1 });
    const claim = body({ type: "claimQuest", index: 0 });
    const reply = await t.post("ordre", claim);
    expect(reply.body).toMatchObject({ status: "done", outcome: { ok: true } });
    await t.settle();
    expect(t.db.argsOf("noter_heros_lot")).toEqual([
      { p_saison: 1, p_mesures: { "chests:earned": 1 } },
    ]);
    // Rejoué : rien de plus.
    await t.post("ordre", claim);
    await t.settle();
    expect(t.db.argsOf("noter_heros_lot")).toHaveLength(1);
  });

  it("dix coffres ouverts notent leurs rangs et leurs accélérateurs en un seul appel, une seule fois", async () => {
    const t = setup();
    t.time.now = AT;
    const base = createPlayer(42, START, AT, { worldSeed: 27, slot: 0 });
    t.states.set("joueur-1", { etat: JSON.parse(serializeState(base)) as unknown, version: 1 });
    const open = body({ type: "openHeroChest", count: HEROES.openAtOnce });
    const reply = await t.post("ordre", open);
    expect(reply.body).toMatchObject({ status: "done", outcome: { ok: true } });
    await t.settle();
    // Un seul appel à la base pour toute la mesure de l'ordre (règle B-12).
    const noted = t.db.argsOf("noter_heros_lot") as { p_mesures: Record<string, number> }[];
    expect(noted).toHaveLength(1);
    const measures = Object.entries(noted[0]?.p_mesures ?? {});
    const count = (prefix: string): number =>
      measures.filter(([name]) => name.startsWith(prefix)).reduce((n, [, amount]) => n + amount, 0);
    expect(count("chests:opened")).toBe(HEROES.openAtOnce);
    expect(count("rank:")).toBe(HEROES.openAtOnce);
    expect(count("boosts:chests")).toBeGreaterThan(0);
    expect(t.db.argsOf("noter_heros")).toEqual([]);
    await t.post("ordre", open);
    await t.settle();
    expect(t.db.argsOf("noter_heros_lot")).toHaveLength(1);
  });
});
