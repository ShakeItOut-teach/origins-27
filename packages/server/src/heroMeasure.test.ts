import { FIGHT_FOES, advance, createPlayer, partyOf, serializeState } from "@o27/core";
import type { GameEvent, PlayerState } from "@o27/core";
import { CHEST_RANKS, CONTEST_THEME_IDS, ESSENCE_SOURCES, HEROES, HERO_RARITIES } from "@o27/data";
import type { ContestTheme, HeroId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  HERO_RESEARCH,
  catchUpMeasures,
  essencesMeasure,
  experienceMeasure,
  heroMeasures,
  rankMeasure,
  rarityMeasure,
  researchMeasure,
  themeMeasure,
} from "./heroMeasure";
import { catchUpNotes } from "./play";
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

const SIDE = {
  troops: [{ troop: "hunter", count: 9, each: 1, strong: false, lost: 1 }],
  lines: [],
  total: 9,
  lossPercent: 10,
} as const;
const BATTLE = {
  mine: "attacker",
  attacker: SIDE,
  defender: SIDE,
  attackerWon: true,
  kind: null,
} as const;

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
        amber: 2,
        gathered: 0,
      },
      { type: "heroGained", at: AT, hero: "heros-limule" },
      {
        type: "heroChestOpened",
        at: AT,
        hero: "heros-mosasaure",
        cells: 3,
        arrival: false,
        guaranteed: false,
        rank: "precious",
        boosts: 3,
        amber: 8,
        gathered: 0,
      },
      { type: "heroDoubled", at: AT, hero: "heros-tiktaalik", cells: 20 },
      { type: "heroStarred", at: AT, hero: "heros-limule", stars: 1, cells: 10, amber: 9 },
      {
        type: "heroDevoured",
        at: AT,
        eater: "heros-tiktaalik",
        eaten: "heros-limule",
        levels: 1,
        level: 2,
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
      { measure: "hero:starred", amount: 1 },
      { measure: "hero:devoured", amount: 1 },
      { measure: "amber:earned", amount: 10 },
      { measure: "amber:spent", amount: 9 },
    ]);
  });

  it("les essences du combat comptent par source, et celles qui attendent un choix (ADR 0256)", () => {
    const told = { type: "leviathanRepelled", at: AT, event: "e:1", battle: BATTLE } as const;
    const events: GameEvent[] = [
      { ...told, essences: { hero: null, gains: { revenge: 4, newFoe: 2 }, waiting: 6 } },
      { ...told, essences: { hero: "heros-mosasaure", gains: { newFoe: 2 }, waiting: 1 } },
      { type: "heroGained", at: AT, hero: "heros-mosasaure", byFights: true },
    ];
    expect(catchUpMeasures(events)).toEqual([
      { measure: "hero:legendary", amount: 1 },
      { measure: "essences:revenge", amount: 4 },
      { measure: "essences:newFoe", amount: 4 },
      { measure: "essences:waiting", amount: 6 },
      { measure: "hero:byFights", amount: 1 },
    ]);
  });

  it("l'expérience gagnée compte à part contre le jeu, le Léviathan et un vrai joueur (ADR 0173)", () => {
    const raid = {
      type: "raidReturned",
      at: AT,
      rival: "o:3",
      won: true,
      gained: { sugar: 0, bricks: 0, proteins: 0 },
      lost: 0,
      losses: 0,
      boosts: 0,
      cancelled: false,
      battle: BATTLE,
      leader: "heros-limule",
    } as const;
    const hunt = {
      type: "huntReturned",
      at: AT,
      prey: "e:1",
      won: true,
      gained: 0,
      lost: 0,
      losses: 0,
      cancelled: false,
      battle: BATTLE,
      leader: "heros-limule",
    } as const;
    const trained = (experience: number) =>
      ({ hero: "heros-limule", experience, level: 1, from: 1 }) as const;
    const events: GameEvent[] = [
      { ...raid, trained: trained(3) },
      { ...raid, trained: trained(4) },
      { ...hunt, trained: trained(20) },
      { ...raid, versus: true, trained: trained(300) },
      { ...raid, versus: true },
    ];
    expect(heroMeasures(body({ type: "harvest", taps: 1 }), done(events))).toEqual([
      { measure: "experience:pve", amount: 7 },
      { measure: "experience:leviathan", amount: 20 },
      { measure: "experience:human", amount: 300 },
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

  it("un héros mis en tête d'une marche compte ; changer ses cellules, non", () => {
    const born = createPlayer(42, START, AT, { worldSeed: 27, slot: 0 });
    const own = { level: 1, stars: 0, experience: 0 };
    const before: PlayerState = {
      ...born,
      heroes: {
        ...born.heroes,
        owned: { "heros-limule": own, "heros-helicoprion": own },
        offense: "heros-limule",
      },
      marches: { ...born.marches, custom: true },
    };
    const march = (n: number, hero: HeroId | null) =>
      body({ type: "setMarch", march: n, hero, party: partyOf({ hunter: 1 }) });
    const placed = [{ measure: "hero:placed", amount: 1 }];
    for (const n of [0, 1, 2])
      expect(heroMeasures(march(n, "heros-helicoprion"), done([]), before)).toEqual(placed);
    expect(heroMeasures(march(0, "heros-limule"), done([]), before)).toEqual([]);
    expect(heroMeasures(march(0, null), done([]), before)).toEqual([]);
    expect(heroMeasures(march(1, "heros-helicoprion"), done([], true), before)).toEqual([]);
    expect(heroMeasures(march(1, "heros-helicoprion"), { status: "invalid" }, before)).toEqual([]);
  });

  it("un coffre de ligue ou du concours ouvert compte, avec les coffres de héros qu'il donnait (ADR 0250, ADR 0259)", () => {
    const opened = (kind: "league" | "contest" | "quest", heroChests?: number): GameEvent => ({
      ...{ type: "rewardOpened", at: AT, kind, level: 0, auto: false },
      loot: {
        ...{ sugar: 1, bricks: 1, proteins: 1, energy: 0, boosts: 0 },
        ...(heroChests === undefined ? {} : { heroChests }),
      },
    });
    const events: GameEvent[] = [
      opened("league", 5),
      { type: "heroChestsEarned", at: AT, count: 5 },
      opened("league"),
      opened("contest", 10),
      { type: "heroChestsEarned", at: AT, count: 10 },
      opened("contest"),
      opened("quest"),
    ];
    const expected = [
      { measure: "chests:earned", amount: 15 },
      { measure: "chests:league", amount: 5 },
      { measure: "chests:contest", amount: 10 },
      { measure: "league:opened", amount: 2 },
      { measure: "contest:opened", amount: 2 },
    ];
    expect(heroMeasures(body({ type: "openReward", index: 0 }), done(events))).toEqual(expected);
    expect(catchUpMeasures(events)).toEqual(expected);
  });

  it("un concours fini avec au moins un point compte pour son thème, à zéro non (ADR 0271)", () => {
    const over = (theme: ContestTheme, score: number): GameEvent => ({
      ...{ type: "contestEnded", at: AT, week: 0, rank: 1 },
      ...{ theme, score },
    });
    const events = [over("loot", 1), over("power", 40), over("troops", 0), over("loot", 9)];
    const expected = [
      { measure: "contest:power", amount: 1 },
      { measure: "contest:loot", amount: 2 },
    ];
    expect(catchUpMeasures(events)).toEqual(expected);
    expect(heroMeasures(body({ type: "harvest", taps: 1 }), done(events))).toEqual(expected);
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
      "chests:league",
      "chests:contest",
      "chests:opened",
      "league:opened",
      "contest:opened",
      ...CONTEST_THEME_IDS.map(themeMeasure),
      "hero:placed",
      "hero:starred",
      "hero:devoured",
      ...FIGHT_FOES.map(experienceMeasure),
      "amber:earned",
      "amber:spent",
      "boosts:chests",
      ...HERO_RARITIES.map(rarityMeasure),
      ...CHEST_RANKS.map(rankMeasure),
      ...HERO_RESEARCH.map(researchMeasure),
      ...ESSENCE_SOURCES.map(essencesMeasure),
      "essences:waiting",
      "hero:followed",
      "hero:byFights",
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
    t.states.set("10000000-0000-4000-8000-000000000001", { etat: ready(AT), version: 1 });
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

  function building(): unknown {
    const base = createPlayer(42, START, AT, { worldSeed: 27, slot: 0 });
    const toLevel = base.organelles.nucleus + 1;
    const construction = {
      organelle: "nucleus",
      toLevel,
      endsAt: AT + 1000,
      durationMs: 1000,
      helped: true,
    };
    return JSON.parse(JSON.stringify({ ...base, construction })) as unknown;
  }

  const NUCLEUS = [{ p_saison: 1, p_mesures: { "chests:earned": HEROES.nucleusChests } }];

  it("une visite note ce qui est arrivé pendant l'absence, une seule fois", async () => {
    const t = setup();
    t.time.now = AT + 5000;
    t.states.set("10000000-0000-4000-8000-000000000001", { etat: building(), version: 1 });
    for (let visit = 0; visit < 2; visit += 1) {
      await t.post("etat");
      await t.settle();
      expect(t.db.argsOf("noter_heros_lot")).toEqual(NUCLEUS);
    }
  });

  it("un ordre refusé compte quand même ce que son rattrapage a donné, une seule fois", async () => {
    const t = setup();
    t.time.now = AT + 5000;
    t.states.set("10000000-0000-4000-8000-000000000001", { etat: building(), version: 1 });
    const refused = body({ type: "starUpHero", hero: "heros-limule" });
    for (let sent = 0; sent < 2; sent += 1) {
      const reply = await t.post("ordre", refused);
      expect(reply.body).toMatchObject({ outcome: { ok: false } });
      await t.settle();
      expect(t.db.argsOf("noter_heros_lot")).toEqual(NUCLEUS);
    }
  });

  it("ce qui arrive hors d'un ordre se note en un seul appel, sans le joueur", async () => {
    const t = setup();
    const waited: Promise<unknown>[] = [];
    const note = catchUpNotes({
      seasonId: 1,
      db: t.db,
      log: () => undefined,
      waitUntil: (work) => waited.push(work),
    });
    note([]);
    note([{ type: "heroGained", at: AT, hero: "heros-limule" }]);
    await Promise.all(waited);
    expect(t.db.argsOf("noter_heros_lot")).toEqual([
      { p_saison: 1, p_mesures: { "hero:common": 1 } },
    ]);
  });

  it("dix coffres ouverts notent leurs rangs et leurs accélérateurs en un seul appel, une seule fois", async () => {
    const t = setup();
    t.time.now = AT;
    const born = createPlayer(42, START, AT, { worldSeed: 27, slot: 0 });
    const base = { ...born, tier: 4, organelles: { ...born.organelles, symbiosome: 1 } };
    t.states.set("10000000-0000-4000-8000-000000000001", {
      etat: JSON.parse(serializeState(base)) as unknown,
      version: 1,
    });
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
