import { ALLIANCE_TECH_IDS, BALANCE, EVOLUTION_IDS, ORGANELLE_IDS } from "@o27/data";
import type { Order, QuestId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  MICRO,
  DAY_MS,
  advance,
  allianceSaid,
  allySpot,
  applyOrder,
  awaitsWords,
  bannerOf,
  cellDistance,
  createPlayer,
  deserializeState,
  drawQuests,
  moveOffer,
  playerCell,
  questReady,
  readCrowd,
  rivalName,
  serializeState,
  withCrowd,
} from "./index";
import type { GameEvent, PlayerState, Quest } from "./index";
import { cellFree } from "./moves";
import { cellIn } from "./ocean";
import { organelleOpen } from "./open-organelles";
import { allyToApproach, cellsGained } from "./quest-approach";
import { feasible } from "./quest-feasible";
import { trackQuests } from "./quests";
import { productionRate } from "./stats";

const START = 1_800_000_000_000;
const NOW = START + 10 * DAY_MS;
const DAY = 11;
const HOUR = 3_600_000;
const PLAYFUL = [
  "openHeroChests",
  "boostBuild",
  "startEvolution",
  "beatPredator",
  "giveAlliance",
  "sayHello",
  "sendEmoji",
  "helpAllies",
  "takeGift",
  "nearAlly",
] as const satisfies readonly QuestId[];

function member(seed = 7, slot = 4, change: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(seed, START, NOW, { worldSeed: 27, slot });
  const { state } = advance(
    {
      ...base,
      tier: 9,
      organelles: {
        ...base.organelles,
        symbiosome: 1,
        mitochondrion: 8,
        vacuole: 8,
        nucleus: 9,
        plasmid: 3,
        ribosome: 8,
        cilia: 8,
        reticulum: 8,
      },
      resources: { sugar: 1e6 * MICRO, bricks: 1e6 * MICRO, proteins: 1e5 * MICRO },
      shieldUntil: 0,
      nextRaidAt: NOW + 30 * DAY_MS,
      ...change,
    },
    NOW,
  );
  if (state.alliance === null) throw new Error("alliance attendue");
  return state;
}

function asked(state: PlayerState, id: QuestId, target: number, more: Partial<Quest> = {}) {
  const quest = { id, target, progress: 0, challenge: false, claimed: false, ...more };
  return { ...state, quests: { day: DAY, items: [quest] } };
}

function done(state: PlayerState, order: Order, now = state.now): PlayerState {
  const step = applyOrder(state, order, now);
  if (!step.ok) throw new Error(step.error);
  return step.state;
}

const progress = (state: PlayerState): number | undefined => state.quests?.items[0]?.progress;
const told = (state: PlayerState, ...events: GameEvent[]) => progress(trackQuests(state, events));

function talking(state: PlayerState): PlayerState {
  const banner = state.alliance?.banner;
  const card = {
    ...{ slot: 41, name: "Bobus maximus", hue: 200, tier: 9, zone: 0, week: 0, contest: 0 },
    scores: { power: 5000, cell: 4000, troops: 1000, loot: 0, defense: 0 },
    ...{ seenAt: NOW - 60_000, family: "predation", banner },
  };
  return withCrowd(state, readCrowd({ cards: [card] }));
}

function lonely(): { readonly state: PlayerState; readonly toward: NonNullable<Quest["toward"]> } {
  for (let slot = 1; slot <= 60; slot += 1) {
    const state = member(7, slot);
    const toward = allyToApproach(state, 6);
    if (toward !== null) return { state, toward };
  }
  throw new Error("un allié attendu");
}

describe("dix quêtes de plus (ADR 0247)", () => {
  it("toutes finissent par sortir, avant l'alliance aucune des siennes", () => {
    const drawn = (tier: number): ReadonlySet<QuestId> => {
      const seen = new Set<QuestId>();
      for (let slot = 1; slot <= 60; slot += 1) {
        const state = talking(member(slot * 31, slot, { boostMs: HOUR }));
        const party = { ...state.troops, hunter: 500, armored: 500 };
        const ready = { ...state, troops: party, tier, quests: null };
        const player = tier < 9 ? { ...ready, alliance: null } : ready;
        for (const { id } of drawQuests(player, slot).items) seen.add(id);
      }
      return seen;
    };
    const late = drawn(9);
    for (const id of PLAYFUL) expect(late.has(id), id).toBe(true);
    const early = drawn(8);
    for (const id of PLAYFUL)
      if (BALANCE.quests.pool[id].tier === 9) expect(early.has(id), id).toBe(false);
  });

  it("ne demandent que ce que le joueur peut faire", () => {
    const state = member();
    expect(feasible({ ...state, boostMs: 0 }, "boostBuild")).toBe(false);
    expect(feasible({ ...state, boostMs: HOUR }, "boostBuild")).toBe(true);
    expect(feasible(state, "sayHello")).toBe(false);
    expect(feasible(talking(state), "sayHello")).toBe(true);
    expect(feasible(talking(state), "sendEmoji")).toBe(true);
    const none = { ...state.troops };
    for (const id of Object.keys(none) as (keyof typeof none)[]) none[id] = 0;
    expect(feasible({ ...state, troops: none }, "beatPredator")).toBe(false);
    for (const id of ["giveAlliance", "helpAllies", "takeGift", "sayHello", "nearAlly"] as const)
      expect(feasible({ ...talking(state), alliance: null }, id), id).toBe(false);
  });

  it("tout au rang 20 dans l'eau : ni chantier ni accélérateur demandé", () => {
    const state = member(7, 4, { boostMs: HOUR });
    const full = { ...state.organelles };
    for (const id of ORGANELLE_IDS) if (organelleOpen(state, id)) full[id] = 20;
    const both = (organelles: PlayerState["organelles"]) =>
      (["build", "boostBuild"] as const).map((id) => feasible({ ...state, organelles }, id));
    expect(both(full)).toEqual([false, false]);
    expect(both({ ...full, mitochondrion: 19 })).toEqual([true, true]);
  });

  it("toutes les recherches pleines : aucun don demandé", () => {
    const state = member();
    const { alliance } = state;
    if (alliance === null) throw new Error("alliance attendue");
    const top = BALANCE.alliance.tech.maxLevel * BALANCE.alliance.tech.maxLevel * 1e6;
    const tech = { ...alliance.tech };
    for (const id of ALLIANCE_TECH_IDS) tech[id] = top;
    const giving = (pool: typeof tech) =>
      feasible({ ...state, alliance: { ...alliance, tech: pool } }, "giveAlliance");
    expect(giving(tech)).toBe(false);
    expect(giving({ ...tech, network: 0 })).toBe(true);
  });

  it("l'aide demandée est déjà là à minuit", () => {
    expect(BALANCE.quests.pool.helpAllies.max).toBeLessThanOrEqual(BALANCE.alliance.help.start);
  });

  it("la foule ne change que les quêtes qu'elle permet : les autres gardent leur ordre et leur objectif", () => {
    const crowded: readonly QuestId[] = ["sayHello", "sendEmoji", "nearAlly", "giveAlliance"];
    let changed = 0;
    for (let slot = 1; slot <= 60; slot += 1) {
      const state = member(slot * 31, slot, { quests: null });
      const plain = (player: PlayerState) =>
        drawQuests(player, slot)
          .items.filter(({ id, challenge }) => !challenge && !crowded.includes(id))
          .map(({ id, target }) => `${id}:${String(target)}`);
      const [alone, among] = [plain(state), plain(talking(state))];
      const shared = Math.min(alone.length, among.length);
      changed += Number(alone.length !== among.length);
      expect(among.slice(0, shared)).toEqual(alone.slice(0, shared));
    }
    expect(changed).toBeGreaterThan(0);
  });

  it("la dernière évolution ouverte est en cours : pas d'autre à demander", () => {
    const state = member();
    const evolutions = { ...state.evolutions };
    for (const id of EVOLUTION_IDS) evolutions[id] = 3;
    const evolution = EVOLUTION_IDS[0];
    evolutions[evolution] = 2;
    const research = { evolution, toLevel: 3, endsAt: NOW + HOUR };
    const busy = { ...state, evolutions, research };
    const at = (plasmid: number) => ({
      ...busy,
      organelles: { ...state.organelles, plasmid },
    });
    expect(feasible(at(3), "startEvolution")).toBe(false);
    expect(feasible(at(4), "startEvolution")).toBe(true);
  });

  it("une évolution qui occupe toute la journée ne laisse pas en demander une autre", () => {
    const state = member();
    const [evolution] = EVOLUTION_IDS;
    const until = (endsAt: number) => ({ ...state, research: { evolution, toLevel: 1, endsAt } });
    expect(feasible(state, "startEvolution")).toBe(true);
    expect(feasible(until(NOW + HOUR), "startEvolution")).toBe(true);
    expect(feasible(until(NOW + 3 * DAY_MS), "startEvolution")).toBe(false);
  });
});

describe("ce qui fait avancer ces quêtes", () => {
  it("chaque don compte, en lot aussi", () => {
    const [tech] = ALLIANCE_TECH_IDS;
    const state = asked(member(), "giveAlliance", 3);
    expect(progress(done(state, { type: "donate", tech, count: 2 }))).toBe(2);
    expect(progress(done(state, { type: "donate", tech, count: 5 }))).toBe(3);
  });

  it("les coffres de héros, l'aide, le cadeau, un prédateur battu", () => {
    const state = member();
    const at = NOW;
    expect(told(asked(state, "helpAllies", 6), { type: "alliesHelped", at, count: 4 })).toBe(4);
    const chests = { ...state, heroes: { ...state.heroes, chests: 3 } };
    const opened = done(asked(chests, "openHeroChests", 3), { type: "openHeroChest", count: 3 });
    expect(progress(opened)).toBe(3);
    const boosted = { type: "boostUsed", at, savedMs: HOUR } as const;
    const boost = asked(state, "boostBuild", 1);
    expect(told(boost, { ...boosted, target: "construction" })).toBe(1);
    expect(told(boost, { ...boosted, target: "research" })).toBe(0);
    const hunt = { type: "huntReturned", at, prey: "p:1", won: true, cancelled: false, losses: 0 };
    const predator = asked(state, "beatPredator", 1);
    expect(told(predator, hunt as unknown as GameEvent)).toBe(1);
    expect(told(predator, { ...hunt, prey: "e:1:2:3" } as unknown as GameEvent)).toBe(1);
    for (const change of [{ prey: "1" }, { won: false }, { cancelled: true }])
      expect(told(predator, { ...hunt, ...change } as unknown as GameEvent)).toBe(0);
  });

  it("lancer une évolution compte, l'annuler l'efface", () => {
    const state = asked(member(), "startEvolution", 1);
    const evolution = EVOLUTION_IDS.find(
      (id) => applyOrder(state, { type: "research", evolution: id }, NOW).ok,
    );
    if (evolution === undefined) throw new Error("évolution attendue");
    const started = done(state, { type: "research", evolution });
    expect(progress(started)).toBe(1);
    expect(progress(done(started, { type: "undoStart", target: "research" }))).toBe(0);
  });

  it("le coffre pris, l'évolution ne s'annule plus", () => {
    const state = asked(member(), "startEvolution", 1);
    const evolution = EVOLUTION_IDS.find(
      (id) => applyOrder(state, { type: "research", evolution: id }, NOW).ok,
    );
    if (evolution === undefined) throw new Error("évolution attendue");
    const claimed = done(done(state, { type: "research", evolution }), {
      type: "claimQuest",
      index: 0,
    });
    expect(claimed.research?.evolution).toBe(evolution);
    expect(applyOrder(claimed, { type: "undoStart", target: "research" }, NOW).ok).toBe(false);
  });

  it("A finie puis B annulée : la quête reste finie, et B s'annule encore une fois le coffre pris", () => {
    const undo = { type: "undoStart", target: "research" } as const;
    const first = done(asked(member(), "startEvolution", 1), {
      type: "research",
      evolution: "venom",
    });
    const { state: grown } = advance(first, first.research?.endsAt ?? 0);
    const second = done(grown, { type: "research", evolution: "shell" });
    expect(progress(done(second, undo))).toBe(1);
    const claimed = done(second, { type: "claimQuest", index: 0 });
    const undone = done(claimed, undo);
    expect(undone.research).toBeNull();
    expect(undone.quests?.items[0]).toMatchObject({ progress: 1, claimed: true });
  });

  it("minuit ferme l'annulation du lancement qui a fini la quête, pas celle d'un autre", () => {
    const undo = { type: "undoStart", target: "research" } as const;
    const late = NOW + DAY_MS - 30_000;
    const after = NOW + DAY_MS + 10_000;
    const day = asked(member(), "startEvolution", 1);
    const won = done(day, { type: "research", evolution: "venom" }, late);
    expect(applyOrder(won, undo, after)).toEqual({ ok: false, error: "nothingToUndo" });
    const first = done(day, { type: "research", evolution: "venom" });
    const second = done(first, { type: "research", evolution: "shell" }, late);
    expect(applyOrder(second, undo, after).ok).toBe(true);
  });

  it("le lancement se garde dans la sauvegarde ; abîmé, il est refusé", () => {
    const day = asked(member(), "startEvolution", 1);
    const started = done(day, { type: "research", evolution: "venom" });
    const launch = started.quests?.items[0]?.launch;
    expect(launch?.evolution).toBe("venom");
    const saved = serializeState(started);
    expect(deserializeState(saved).quests).toEqual(started.quests);
    for (const bad of [
      "null",
      "{}",
      '{"evolution":"moon","level":1}',
      '{"evolution":"venom","level":0}',
    ])
      expect(() => deserializeState(saved.replace(JSON.stringify(launch), bad))).toThrow(TypeError);
  });

  it("bonjour et émoji : chacun sa quête, une seule fois, jamais sans alliance", () => {
    const hello = { hello: true, emoji: false };
    const state = asked(member(), "sayHello", 1);
    expect(progress(allianceSaid(state, hello).state)).toBe(1);
    expect(progress(allianceSaid(state, { hello: false, emoji: true }).state)).toBe(0);
    expect(progress(allianceSaid(asked(state, "sendEmoji", 1), hello).state)).toBe(0);
    expect(progress(allianceSaid({ ...state, alliance: null }, hello).state)).toBe(0);
    expect(awaitsWords(state, hello, NOW)).toBe(true);
    expect(awaitsWords(state, { hello: false, emoji: true }, NOW)).toBe(false);
    expect(awaitsWords(allianceSaid(state, hello).state, hello, NOW)).toBe(false);
    expect(awaitsWords(state, hello, NOW + DAY_MS)).toBe(true);
    expect(awaitsWords({ ...state, alliance: null }, hello, NOW)).toBe(false);
  });
});

describe("avancer vers un allié", () => {
  it("vise un allié de la même zone, avec une case libre et un prix d'une heure au plus", () => {
    let found = 0;
    for (let slot = 1; slot <= 60; slot += 1) {
      const state = member(7, slot);
      const toward = allyToApproach(state, 10);
      if (toward === null) continue;
      found += 1;
      expect(bannerOf(state.worldSeed, toward.slot)).toBe(state.alliance?.banner);
      const home = playerCell(state);
      expect({ x: toward.fromX, y: toward.fromY }).toEqual({ x: home.x, y: home.y });
      const near: { x: number; y: number }[] = [];
      for (let dx = -16; dx <= 16; dx += 1)
        for (let dy = -16; dy <= 16; dy += 1) near.push({ x: home.x + dx, y: home.y + dy });
      const good = near.some((cell) => {
        if (cellsGained(state, toward, cell) < 10 || !cellFree(state, cell, NOW)) return false;
        const { cost } = moveOffer(state, cell);
        return (["sugar", "bricks"] as const).every(
          (id) => cost[id] <= productionRate(state, id) * HOUR,
        );
      });
      expect(good, String(slot)).toBe(true);
    }
    expect(found).toBeGreaterThan(10);
  });

  it("trop cher, en route ou devenu APEX : elle ne sort pas", () => {
    const { state } = lonely();
    const poor = {
      ...state,
      organelles: { ...state.organelles, mitochondrion: 0, ribosome: 0, cilia: 0 },
    };
    expect(allyToApproach(poor, 6)).toBeNull();
    expect(allyToApproach({ ...state, apex: { endsAt: NOW, place: 12 } }, 6)).toBeNull();
    const move = { x: 1, y: 1, startedAt: NOW, endsAt: NOW + HOUR };
    expect(allyToApproach({ ...state, move } as unknown as PlayerState, 6)).toBeNull();
  });

  it("compte les cases gagnées, garde la meilleure, et finit au nombre demandé", () => {
    const { state, toward } = lonely();
    const from = { x: toward.fromX, y: toward.fromY };
    const ally = allySpot(state, toward);
    const total = cellDistance(from, ally);
    const at = (cells: number) => ({
      x: Math.round(from.x + ((ally.x - from.x) * cells) / total),
      y: Math.round(from.y + ((ally.y - from.y) * cells) / total),
    });
    const moved = (cell: { x: number; y: number }): GameEvent => ({
      type: "cellMoved",
      at: NOW,
      ...cell,
    });
    const quest = asked(state, "nearAlly", 6, { toward });
    const some = told(quest, moved(at(3))) ?? 0;
    expect(some).toBeGreaterThan(0);
    expect(some).toBeLessThan(6);
    expect(told(quest, moved(at(3)), moved(from))).toBe(some);
    const far = trackQuests(quest, [moved(at(8))]);
    expect(far.quests?.items.every(questReady)).toBe(true);
    expect(told(quest, moved(at(-5)))).toBe(0);
  });

  it("redescendre ne fait rien gagner : la quête vise un allié de la nouvelle zone, et un trajet la finit", () => {
    let tried = 0;
    for (let slot = 1; slot <= 60 && tried === 0; slot += 1) {
      const state = member(7, slot, { zone: 1 });
      const toward = allyToApproach(state, 6);
      if (toward === null) continue;
      const step = applyOrder(
        asked(state, "nearAlly", 6, { toward }),
        { type: "descend", zone: 0 },
        NOW,
      );
      if (!step.ok) continue;
      const [quest] = step.state.quests?.items ?? [];
      expect(quest?.progress).toBe(0);
      if (quest?.toward === undefined || quest.toward.slot === toward.slot) continue;
      const aim = quest.toward;
      const home = playerCell(step.state);
      expect({ x: aim.fromX, y: aim.fromY }).toEqual({ x: home.x, y: home.y });
      const total = cellDistance(home, aim);
      const landed = {
        ...({ type: "cellMoved", at: NOW } as const),
        x: Math.round(home.x + ((aim.x - home.x) * 8) / total),
        y: Math.round(home.y + ((aim.y - home.y) * 8) / total),
      };
      expect(told(step.state, landed)).toBe(6);
      tried += 1;
    }
    expect(tried).toBe(1);
  });

  it("changer de zone sans nouvel allié : elle garde le sien, comptée depuis la nouvelle case", () => {
    let tried = 0;
    for (let slot = 1; slot <= 60 && tried === 0; slot += 1) {
      const state = member(7, slot, { zone: 1 });
      const toward = allyToApproach(state, 6);
      if (toward === null) continue;
      const apex = { endsAt: NOW, place: 12 };
      const landed = { ...asked(state, "nearAlly", 6, { toward }), apex };
      const below = applyOrder(landed, { type: "descend", zone: 0 }, NOW);
      if (!below.ok) continue;
      const home = playerCell(below.state);
      expect(below.state.quests?.items[0]).toMatchObject({
        progress: 0,
        toward: { ...toward, fromX: home.x, fromY: home.y },
      });
      const step = { type: "cellMoved", at: NOW, x: home.x + 1, y: home.y } as const;
      expect(told(below.state, step)).toBeLessThanOrEqual(2);
      tried += 1;
    }
    expect(tried).toBe(1);
  });

  it("l'allié part, change de zone ou d'alliance, ou le joueur en change : elle reste faisable", () => {
    const { state, toward } = lonely();
    const quest = asked(state, "nearAlly", 6, { toward });
    const step = { x: toward.x - toward.fromX, y: toward.y - toward.fromY };
    const total = cellDistance({ x: toward.fromX, y: toward.fromY }, toward);
    const landed = {
      ...({ type: "cellMoved", at: NOW } as const),
      x: Math.round(toward.fromX + (step.x * 8) / total),
      y: Math.round(toward.fromY + (step.y * 8) / total),
    };
    const card = {
      ...{ slot: toward.slot, name: "Nora des Abysses", hue: 200, tier: 9, week: 0, contest: 0 },
      scores: { power: 5000, cell: 4000, troops: 1000, loot: 0, defense: 0 },
      ...{ seenAt: NOW - 60_000, family: "predation" },
    };
    const upstairs = withCrowd(quest, readCrowd({ cards: [{ ...card, zone: 2, banner: "aby" }] }));
    const gone = withCrowd(quest, readCrowd({ cards: [] }));
    const banner = state.alliance?.banner === "aby" ? "krk" : "aby";
    const changed = {
      ...quest,
      alliance: state.alliance === null ? null : { ...state.alliance, banner },
    } satisfies PlayerState;
    for (const now of [quest, upstairs, gone, changed, { ...quest, alliance: null }])
      expect(told(now, landed)).toBe(6);
    expect(rivalName(upstairs, `o:${String(toward.slot)}`)).toBe("Nora des Abysses");
    expect(rivalName(gone, `o:${String(toward.slot)}`)).not.toBe("");
  });

  it("l'allié a changé de zone : la carte mène à sa vraie case, et s'en approcher compte", () => {
    const { state, toward } = lonely();
    const card = {
      ...{ slot: toward.slot, name: "Nora des Abysses", hue: 200, tier: 9, week: 0, contest: 0 },
      scores: { power: 5000, cell: 4000, troops: 1000, loot: 0, defense: 0 },
      ...{ seenAt: NOW - 60_000, family: "predation", zone: 2, banner: "aby" },
    };
    const quest = asked(state, "nearAlly", 6, { toward });
    const upstairs = withCrowd(quest, readCrowd({ cards: [card] }));
    const there = cellIn(27, toward.slot, 2);
    expect(allySpot(upstairs, toward)).toEqual({ x: there.x, y: there.y });
    const from = { x: toward.fromX, y: toward.fromY };
    const total = cellDistance(from, there);
    const landed = {
      ...({ type: "cellMoved", at: NOW } as const),
      x: Math.round(from.x + ((there.x - from.x) * 8) / total),
      y: Math.round(from.y + ((there.y - from.y) * 8) / total),
    };
    expect(told(upstairs, landed)).toBe(6);
  });

  it("l'allié visé se garde dans la sauvegarde ; abîmé, il est refusé", () => {
    const { state, toward } = lonely();
    const quest = asked(state, "nearAlly", 6, { toward });
    const saved = serializeState(quest);
    expect(deserializeState(saved).quests).toEqual(quest.quests);
    for (const bad of ["null", "{}", '{"slot":-1,"x":1,"y":1,"fromX":1,"fromY":1}'])
      expect(() => deserializeState(saved.replace(JSON.stringify(toward), bad))).toThrow(TypeError);
  });
});
