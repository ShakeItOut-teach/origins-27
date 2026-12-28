import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  createPlayer,
  deserializeState,
  humanCard,
  isAlly,
  nearRivals,
  oceanRivals,
  partyOf,
  playerDeposits,
  readCrowd,
  serializeState,
  slotOf,
  sortiesOf,
  visiblePlaces,
  visiblePrey,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, BANNER_IDS, GESTURE_KEEP_DAYS, GESTURE_MAX } from "@o27/data";
import type { BannerId, Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import { describeReturn } from "./community";
import { createMemoryRepository, createMemoryWar } from "./memory";
import { NOW as ROUTER_NOW, START, setup } from "./router-setup";
import { handleOrder, handleState } from "./service";
import type { OrderReply, ServerDeps } from "./service";
import type { RaidRecord, WarRepository } from "./war";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS + 12 * 3_600_000;
const ALICE = "joueur-alice";
const PARTY = partyOf({ hunter: 20 });

function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

function human(seed: number, slot: number, hunters: number, flag: number): PlayerState {
  const born = createPlayer(seed, SEASON, NOW, { worldSeed: 27, slot });
  const banner: BannerId = BANNER_IDS[flag] ?? BANNER_IDS[0];
  const ready: PlayerState = {
    ...born,
    tier: 9,
    energy: BALANCE.energy.max,
    organelles: { ...born.organelles, vacuole: 30, mitochondrion: 5 },
    resources: { sugar: 900 * MICRO, bricks: 900 * MICRO, proteins: 90 * MICRO },
    troops: partyOf({ hunter: hunters }),
    shieldUntil: 0,
    nextRaidAt: NOW + 20 * DAY_MS,
  };
  const { state } = advance(ready, NOW);
  if (state.alliance === null) throw new Error("alliance attendue");
  return { ...state, alliance: { ...state.alliance, banner } };
}

async function world(more: Partial<PlayerState> = {}) {
  const repo = createMemoryRepository();
  const war = createMemoryWar(repo);
  const time = { now: NOW };
  const alice = { ...human(7, 4, 90, 0), ...more };
  const slots = oceanRivals(alice)
    .slice(0, 4)
    .map((rival) => slotOf(rival.id) ?? -1);
  const targets = slots.map((slot, index) => human(8 + index, slot, 6, 1));
  const seeds: [string, PlayerState][] = [
    [ALICE, alice],
    ...targets.map((state, index): [string, PlayerState] => [`cible-${String(index)}`, state]),
  ];
  for (const [playerId, state] of seeds) {
    await repo.commit({ playerId, expectedVersion: 0, state: serializeState(state), order: null });
    war.place(state.slot, playerId);
  }
  const stateOf = async (playerId: string): Promise<PlayerState> => {
    const stored = await repo.load(playerId);
    if (stored === null) throw new Error("partie attendue");
    return deserializeState(stored.state);
  };
  const deps: ServerDeps = {
    repo,
    war,
    crowd: async () =>
      readCrowd({
        cards: await Promise.all(seeds.map(async ([who]) => humanCard(await stateOf(who)))),
      }),
    clock: () => time.now,
    newSeed: () => 1,
    seasonStart: SEASON,
    worldSeed: 27,
  };
  let sent = 0;
  const order = (body: Order, orderId = id((sent += 1)), queue: WarRepository = war) =>
    handleOrder({ ...deps, war: queue }, ALICE, { orderId, order: body });
  const rival = (index: number): string => `o:${String(slots[index])}`;
  const raid = (index: number): Order => ({ type: "sendRaid", rival: rival(index), party: PARTY });
  return { repo, war, time, deps, targets, stateOf, order, rival, raid };
}

const done = (reply: OrderReply) => (reply.status === "done" ? reply.outcome : reply.status);

describe("trois attaques contre des humains en même temps (ADR 0161)", () => {
  it("parties au même instant, elles font trois lignes, et chacune se joue une seule fois", async () => {
    const { war, time, deps, stateOf, order, raid } = await world();
    for (const index of [0, 1, 2])
      expect(done(await order(raid(index)))).toMatchObject({ ok: true });
    expect(new Set(war.attacks().map((attack) => attack.record.startedAt)).size).toBe(1);
    expect(war.attacks().map((attack) => attack.defender)).toEqual([
      "cible-0",
      "cible-1",
      "cible-2",
    ]);

    time.now = Math.max(...war.attacks().map((attack) => attack.record.resolveAt)) + 1000;
    const visits = ["cible-0", ALICE, "cible-1", "cible-2"].map((who) => handleState(deps, who));
    for (const reply of await Promise.all(visits)) expect(reply.status).toBe("done");
    await handleState(deps, ALICE);
    expect(war.attacks().map((attack) => attack.status)).toEqual([
      "resolved",
      "resolved",
      "resolved",
    ]);
    for (const index of [0, 1, 2]) {
      const target = await stateOf(`cible-${String(index)}`);
      expect(target.reports.filter((report) => report.kind === "defense")).toHaveLength(1);
      expect(war.attacks()[index]?.summary?.fought).toBe(true);
    }

    time.now += 6 * 3_600_000;
    const home = await handleState(deps, ALICE);
    if (home.status !== "done") throw new Error("état attendu");
    expect(home.state.sorties).toEqual([]);
    expect(home.state.reports.filter((report) => report.kind === "raid")).toHaveLength(3);
  });

  it("trois attaques parties et une reçue, toutes échues : une seule visite joue les quatre, chacune à son heure", async () => {
    const { repo, war, time, deps, stateOf, order, raid } = await world();
    const higher = serializeState({ ...(await stateOf("cible-3")), zone: 2 });
    await repo.commit({ playerId: "cible-3", expectedVersion: 1, state: higher, order: null });
    for (const index of [0, 1, 2]) await order(raid(index));
    const body: Order = { type: "sendRaid", rival: "o:4", party: partyOf({ hunter: 6 }) };
    const back = await handleOrder(deps, "cible-3", { orderId: id(90), order: body });
    expect(done(back)).toMatchObject({ ok: true });
    time.now = Math.max(...war.attacks().map((attack) => attack.record.resolveAt)) + 60_000;
    await handleState(deps, ALICE);
    const fought = war.attacks().map((attack) => attack.summary?.fought);
    expect(fought).toEqual([true, true, true, true]);
    const alice = await stateOf(ALICE);
    const defense = alice.reports.find((report) => report.kind === "defense");
    expect(defense?.at).toBe(war.attacks()[3]?.record.resolveAt);
  });

  it("chaque ordre écrit toutes ses attaques en un seul appel à la base (B-12)", async () => {
    const { war, order, raid } = await world();
    const calls: number[] = [];
    const watched = {
      ...war,
      syncRaids: (who: string, records: readonly RaidRecord[]) => {
        calls.push(records.length);
        return war.syncRaids(who, records);
      },
    };
    for (const index of [0, 1, 2]) await order(raid(index), undefined, watched);
    expect(calls).toEqual([1, 2, 3]);
  });

  it("rappeler l'une laisse les deux autres se battre", async () => {
    const { war, time, deps, targets, stateOf, order, raid, rival } = await world();
    for (const index of [0, 1, 2]) await order(raid(index));
    time.now += 1000;
    expect(done(await order({ type: "cancelRaid" }))).toMatchObject({ error: "whichSortie" });
    const recalled = await order({ type: "cancelRaid", target: rival(1) });
    expect(done(recalled)).toMatchObject({ ok: true });
    expect(war.attacks().map((attack) => attack.status)).toEqual([
      "pending",
      "cancelled",
      "pending",
    ]);
    time.now += 6 * 3_600_000;
    await handleState(deps, ALICE);
    expect(war.attacks().map((attack) => attack.status)).toEqual([
      "resolved",
      "cancelled",
      "resolved",
    ]);
    expect((await stateOf("cible-1")).troops).toEqual(targets[1]?.troops);
  });

  it("quatre ordres au même instant : trois partent, le quatrième est refusé, rien en double", async () => {
    const { war, stateOf, order, raid } = await world();
    const replies = [];
    for (const pair of [
      [raid(0), raid(1)],
      [raid(2), raid(3)],
    ]) {
      replies.push(...(await Promise.all(pair.map((body) => order(body)))));
    }
    const outcomes = replies.map(done);
    expect(outcomes.filter((outcome) => typeof outcome === "object" && outcome.ok)).toHaveLength(3);
    expect(outcomes).toContainEqual(expect.objectContaining({ ok: false, error: "sortiesFull" }));
    const alice = await stateOf(ALICE);
    expect(sortiesOf(alice, "raid")).toHaveLength(3);
    expect(alice.troops.hunter).toBe(30);
    expect(war.attacks()).toHaveLength(3);
  });

  it("rejouer un départ ou un rappel ne refait rien", async () => {
    const { time, stateOf, order, raid, rival } = await world();
    await order(raid(0), id(50));
    await order(raid(1), id(51));
    const energy = (await stateOf(ALICE)).energy;
    expect(await order(raid(0), id(50))).toMatchObject({ replayed: true, outcome: { ok: true } });
    expect((await stateOf(ALICE)).energy).toBe(energy);
    time.now += 1000;
    const recall: Order = { type: "cancelRaid", target: rival(0) };
    await order(recall, id(52));
    const after = await stateOf(ALICE);
    expect(await order(recall, id(52))).toMatchObject({ replayed: true, outcome: { ok: true } });
    expect((await stateOf(ALICE)).sorties).toEqual(after.sorties);
    expect((await stateOf(ALICE)).energy).toBe(after.energy);
  });

  it("la carte que les autres voient ne dit ni les sorties, ni leurs cibles (B-18)", async () => {
    const { stateOf, order, raid, rival } = await world();
    const before = humanCard(await stateOf(ALICE));
    for (const index of [0, 1, 2]) await order(raid(index));
    const card = humanCard(await stateOf(ALICE));
    expect(Object.keys(card).sort()).toEqual(Object.keys(before).sort());
    for (const index of [0, 1, 2]) expect(JSON.stringify(card)).not.toContain(rival(index));
  });
});

describe("l'heure de jeu réel de l'attaqué (ADR 0248)", () => {
  it("un combat réglé pendant l'absence ne compte pas comme une présence", async () => {
    const { war, time, deps, stateOf, order, raid } = await world();
    const before = await stateOf("cible-0");
    expect(before.firstHour?.leftMs).toBeGreaterThan(0);
    expect(done(await order(raid(0)))).toMatchObject({ ok: true });
    time.now = Math.max(...war.attacks().map((attack) => attack.record.resolveAt), before.energyAt);
    time.now += 1000;
    await handleState(deps, ALICE);
    const after = await stateOf("cible-0");
    expect(after.reports.filter((report) => report.kind === "defense")).toHaveLength(1);
    expect(after.now).toBeGreaterThan(before.now);
    expect(after.firstHour).toEqual(before.firstHour);
  });
});

describe("la première attaque contre un rival est offerte (ADR 0241)", () => {
  const TIRED = { energy: 0, energyAt: NOW, firstHour: null };

  it("sans énergie, elle part contre un vrai joueur ; rejouée, elle ne donne rien de plus", async () => {
    const { war, stateOf, order, raid } = await world(TIRED);
    expect(done(await order(raid(2), id(60)))).toMatchObject({ ok: true });
    const alice = await stateOf(ALICE);
    expect(alice.energy).toBe(0);
    expect(alice.firstRaidDone).toBe(true);
    expect(alice.tutorialRewards).toEqual([]);
    expect(war.attacks()).toHaveLength(1);
    expect(await order(raid(2), id(60))).toMatchObject({ replayed: true, outcome: { ok: true } });
    expect((await stateOf(ALICE)).energy).toBe(0);
    expect(done(await order(raid(1), id(61)))).toMatchObject({ ok: false, error: "noEnergy" });
  });

  it("l'annuler ne la rend pas, et la suivante coûte son prix", async () => {
    const { time, stateOf, order, raid, rival } = await world(TIRED);
    await order(raid(0));
    time.now += 1000;
    expect(done(await order({ type: "cancelRaid", target: rival(0) }))).toMatchObject({ ok: true });
    time.now += 10_000;
    expect(done(await order(raid(1)))).toMatchObject({ ok: false, error: "noEnergy" });
    expect((await stateOf(ALICE)).energy).toBe(0);
  });

  it("deux départs au même instant : une seule est offerte", async () => {
    const { war, stateOf, order, raid } = await world(TIRED);
    const outcomes = (await Promise.all([order(raid(0)), order(raid(1))])).map(done);
    expect(outcomes.filter((one) => typeof one === "object" && one.ok)).toHaveLength(1);
    expect(war.attacks()).toHaveLength(1);
    expect((await stateOf(ALICE)).firstRaidDone).toBe(true);
  });

  it("le cadeau du tuto déjà pris sans attaquer : l'attaque reste offerte", async () => {
    const { stateOf, order, raid } = await world(TIRED);
    expect(done(await order({ type: "claimTutorial", tutorial: "Attack" }))).toMatchObject({
      ok: true,
    });
    expect(done(await order(raid(0)))).toMatchObject({ ok: true });
    expect((await stateOf(ALICE)).energy).toBe(0);
  });

  it("un site resté ouvert en version 45 : sa partie s'ouvre en 46, son attaque part, offerte ou non selon son passé (C-16)", async () => {
    for (const [tutorialRewards, reply] of [
      [undefined, { ok: true }],
      [["Attack"], { ok: false, error: "noEnergy" }],
    ] as const) {
      const { repo, stateOf, order, raid } = await world(TIRED);
      const stored = await repo.load(ALICE);
      if (stored === null) throw new Error("partie attendue");
      const former = JSON.parse(stored.state) as object;
      const state = JSON.stringify({ ...former, version: 45, tutorialRewards });
      await repo.commit({ playerId: ALICE, expectedVersion: stored.version, state, order: null });
      expect(done(await order(raid(0)))).toMatchObject(reply);
      expect((await stateOf(ALICE)).firstRaidDone).toBe(true);
    }
  });
});

describe("les ordres de sortie passent la porte du serveur", () => {
  const at = START + 3 * DAY_MS + 3_600_000;
  const slot = 4;

  function ready(): unknown {
    const born = createPlayer(7, START, at, { worldSeed: 27, slot });
    const state: PlayerState = {
      ...born,
      tier: 4,
      energy: BALANCE.energy.max,
      organelles: { ...born.organelles, nursery: 1, mitochondrion: 3 },
      troops: partyOf({ hunter: 40 }),
    };
    return JSON.parse(serializeState(state)) as unknown;
  }

  const [first, second] = visiblePlaces(27, slot);
  const [prey] = visiblePrey(27, slot);

  it("avec leur cible, comme les anciens sans cible ; une cible mal formée est refusée", async () => {
    if (!first || !second || !prey) throw new Error("cibles attendues");
    expect(ROUTER_NOW).toBe(at);
    const t = setup();
    t.states.set("10000000-0000-4000-8000-000000000001", { etat: ready(), version: 1 });
    let n = 0;
    const post = async (order: unknown) => {
      n += 1;
      const reply = await t.post("ordre", { orderId: id(n), order });
      return reply.body;
    };
    const ok = { status: "done", outcome: { ok: true } };
    expect(await post({ type: "sendExpedition", place: first.id })).toMatchObject(ok);
    expect(await post({ type: "sendExpedition", place: second.id })).toMatchObject(ok);
    expect(
      await post({ type: "sendHunt", prey: prey.id, party: partyOf({ hunter: 5 }) }),
    ).toMatchObject(ok);
    expect(await post({ type: "cancelExpedition", target: "' or 1=1" })).toEqual({
      status: "invalid",
    });
    expect(await post({ type: "cancelExpedition" })).toMatchObject({
      outcome: { ok: false, error: "whichSortie" },
    });
    expect(await post({ type: "cancelExpedition", target: second.id })).toMatchObject(ok);
    expect(await post({ type: "cancelExpedition" })).toMatchObject(ok);
    expect(await post({ type: "cancelHunt" })).toMatchObject(ok);

    await t.settle();
    const count = (gesture: string) => ({
      p_jour: "2027-01-04",
      p_palier: 4,
      p_gestes: { [gesture]: 1 },
      p_plafond: GESTURE_MAX,
      p_garder_jours: GESTURE_KEEP_DAYS,
    });
    expect(t.db.argsOf("noter_gestes")).toEqual([
      count("sortieOne"),
      count("sortieTwo"),
      count("sortieThree"),
    ]);
  });

  it("compte l'attaque offerte une fois, et à part celle que l'énergie aurait bloquée ; ni rejouée, ni la suivante, ni un refus (C-17)", async () => {
    if (!prey) throw new Error("proie attendue");
    const player = "10000000-0000-4000-8000-000000000001";
    for (const [energy, first, hunted] of [
      [0, { raidFirst: 1, raidFirstTired: 1 }, false],
      [BALANCE.rivals.raid.energy - 1, { raidFirst: 1, raidFirstTired: 1 }, true],
      [BALANCE.rivals.raid.energy, { raidFirst: 1 }, false],
      [BALANCE.energy.max, { raidFirst: 1 }, true],
    ] as const) {
      const born = createPlayer(7, START, at, { worldSeed: 27, slot });
      const { state } = advance({ ...born, tier: 7, troops: partyOf({ hunter: 40 }) }, at);
      const targets = nearRivals(state).filter((rival) => !isAlly(state, rival));
      const etat = JSON.parse(
        serializeState({ ...state, energy, energyAt: at, firstHour: null }),
      ) as unknown;
      const t = setup();
      t.states.set(player, { etat, version: 1 });
      const post = async (n: number, order: Order) =>
        (await t.post("ordre", { orderId: id(n), order })).body;
      const raid = (index: number, hunter = 5): Order => ({
        type: "sendRaid",
        rival: targets[index]?.id ?? "",
        party: partyOf({ hunter }),
      });
      const ok = { outcome: { ok: true } };
      expect(await post(1, raid(0, 41))).toMatchObject({ outcome: { ok: false } });
      expect(await post(3, raid(0))).toMatchObject(ok);
      expect(await post(3, raid(0))).toMatchObject({ replayed: true });
      expect(await post(4, raid(1))).toMatchObject({
        outcome: { ok: energy >= BALANCE.rivals.raid.energy },
      });
      const hunt: Order = { type: "sendHunt", prey: prey.id, party: partyOf({ hunter: 5 }) };
      expect(await post(5, hunt)).toMatchObject({ outcome: { ok: hunted } });
      await t.settle();
      const firsts = t.db
        .argsOf("noter_gestes")
        .filter((args) => JSON.stringify(args).includes('"raid'));
      expect(firsts, String(energy)).toEqual([
        {
          p_jour: "2027-01-04",
          p_palier: 7,
          p_gestes: first,
          p_plafond: GESTURE_MAX,
          p_garder_jours: GESTURE_KEEP_DAYS,
        },
      ]);
    }
  });

  it("un rappel rend sa prise aux autres humains, une seule fois", async () => {
    if (!first) throw new Error("lieu attendu");
    const born = createPlayer(7, START, at, { worldSeed: 27, slot });
    const base: PlayerState = { ...born, tier: 6, energy: BALANCE.energy.max };
    const [near, next] = playerDeposits(base, at).filter((entry) => entry.zone === base.zone);
    if (!near || !next) throw new Error("gisements attendus");
    const t = setup();
    const etat = JSON.parse(serializeState(base)) as unknown;
    t.states.set("10000000-0000-4000-8000-000000000001", { etat, version: 1 });
    let n = 0;
    const post = (order: unknown, orderId = id((n += 1))) => t.post("ordre", { orderId, order });
    const amounts = (name: string) => t.db.argsOf(name);
    await post({ type: "gather", deposit: near.id });
    await post({ type: "gather", deposit: next.id });
    await post({ type: "cancelExpedition", target: next.id }, id(20));
    await post({ type: "cancelExpedition", target: next.id }, id(20));
    await post({ type: "cancelExpedition" });
    await post({ type: "cancelExpedition" });
    await post({ type: "sendExpedition", place: first.id });
    await post({ type: "cancelExpedition", target: first.id });
    await t.settle();
    const [one, other] = amounts("prendre_gisement");
    expect(one).toMatchObject({
      p_gisement: near.id,
      p_joueur: "10000000-0000-4000-8000-000000000001",
    });
    expect(amounts("rendre_gisement")).toEqual([other, one]);
  });

  it("une récolte automatique n'a rien pris dans la base : son rappel n'y rend rien", () => {
    const born = createPlayer(7, START, at, { worldSeed: 27, slot });
    const base: PlayerState = { ...born, tier: 6, energy: BALANCE.energy.max };
    const [near] = playerDeposits(base, at).filter((entry) => entry.zone === base.zone);
    if (!near) throw new Error("gisement attendu");
    const sent = applyOrder(base, { type: "gather", deposit: near.id }, at);
    if (!sent.ok) throw new Error(sent.error);
    const reply = (auto: boolean): OrderReply => {
      const sorties = sortiesOf(sent.state, "expedition").map((trip) => ({
        ...trip,
        ...(auto && { auto }),
      }));
      const recalled = applyOrder({ ...sent.state, sorties }, { type: "cancelExpedition" }, at + 1);
      if (!recalled.ok) throw new Error(recalled.error);
      const { state, events } = recalled;
      return { status: "done", state, outcome: { ok: true, events } };
    };
    expect(describeReturn(ALICE, reply(false))).toMatchObject({ player: ALICE, deposit: near.id });
    expect(describeReturn(ALICE, reply(true))).toBeNull();
  });

  it("une récolte en route d'une partie de la version 33, récolte automatique allumée, ne rend rien à la base", () => {
    const born = createPlayer(7, START, at, { worldSeed: 27, slot });
    const base: PlayerState = { ...born, tier: 6, energy: BALANCE.energy.max };
    const [near] = playerDeposits(base, at).filter((entry) => entry.zone === base.zone);
    if (!near) throw new Error("gisement attendu");
    const sent = applyOrder(base, { type: "gather", deposit: near.id }, at);
    if (!sent.ok) throw new Error(sent.error);
    const { sorties, ...rest } = JSON.parse(serializeState(sent.state)) as {
      readonly sorties: readonly Record<string, unknown>[];
    };
    const [trip] = sorties;
    if (!trip) throw new Error("récolte attendue");
    const { type, ...expedition } = trip;
    expect(type).toBe("expedition");
    const recall = (autoHarvest: boolean) => {
      const single = { expedition, hunt: null, raid: null, taming: null };
      const saved = JSON.stringify({ ...rest, ...single, version: 33, autoHarvest });
      const recalled = applyOrder(deserializeState(saved), { type: "cancelExpedition" }, at + 1);
      if (!recalled.ok) throw new Error(recalled.error);
      const { state, events } = recalled;
      expect(state.taken).toEqual(base.taken);
      return describeReturn(ALICE, { status: "done", state, outcome: { ok: true, events } });
    };
    expect(recall(false)).toEqual({
      player: ALICE,
      deposit: near.id,
      amount: sent.state.taken[near.id],
    });
    expect(recall(true)).toBeNull();
  });

  it("un départ refusé ou rejoué ne compte pas dans la mesure", async () => {
    if (!first) throw new Error("lieu attendu");
    const t = setup();
    t.states.set("10000000-0000-4000-8000-000000000001", { etat: ready(), version: 1 });
    const body = { orderId: id(1), order: { type: "sendExpedition", place: first.id } };
    await t.post("ordre", body);
    await t.post("ordre", body);
    await t.post("ordre", { ...body, orderId: id(2) });
    await t.settle();
    expect(t.db.argsOf("noter_gestes")).toHaveLength(1);
  });
});
