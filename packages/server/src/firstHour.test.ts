import {
  DAY_MS,
  advance,
  createPlayer,
  deserializeState,
  inFirstHour,
  serializeState,
  stampPresence,
  visiblePlaces,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, FIRST_HOUR_AWAY_MINUTES } from "@o27/data";
import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createMemoryRepository } from "./memory";
import { firstHourMeasure, refillMeasure } from "./firstHourMeasure";
import { autoBackMeasure } from "./play";
import { handleOrder, handleState } from "./service";
import type { ServerDeps } from "./service";
import { START, setup } from "./router-setup";

const SEASON = 1_800_000_000_000;
const BIRTH = SEASON + 2 * DAY_MS + 7_200_000;
const HOUR_MS = BALANCE.energy.firstRefillSeconds * 1000;
const PAUSE_MS = BALANCE.energy.firstRefillPauseSeconds * 1000;
const WITHIN_MS = BALANCE.energy.firstRefillWithinSeconds * 1000;
const MINUTE = 60_000;
const LOW = 3 * BALANCE.energy.perPoint;
const PLAYER = "joueur-alice";
const [PLACE] = visiblePlaces(27, 0);

const leftOf = (state: PlayerState): number =>
  (state.firstHour?.leftMs ?? 0) + Math.max(0, state.energyAt - state.now);

function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

function world() {
  const time = { now: BIRTH };
  const repo = createMemoryRepository();
  const kept: (readonly [PlayerState, PlayerState])[] = [];
  const deps: ServerDeps = {
    repo,
    clock: () => time.now,
    newSeed: () => 7,
    seasonStart: SEASON,
    worldSeed: 27,
    onKept: (before, after) => kept.push([before, after]),
  };
  const stateOf = async () => {
    const stored = await repo.load(PLAYER);
    if (stored === null) throw new Error("partie attendue");
    return deserializeState(stored.state);
  };
  const put = async (more: Partial<PlayerState>) => {
    const stored = await repo.load(PLAYER);
    if (stored === null) throw new Error("partie attendue");
    const state = serializeState({ ...deserializeState(stored.state), ...more });
    await repo.commit({ playerId: PLAYER, expectedVersion: stored.version, state, order: null });
  };
  const order = (n: number, sent: Order, more: object = {}) =>
    handleOrder(deps, PLAYER, { orderId: id(n), order: sent, ...more });
  return { time, deps, kept, stateOf, put, order };
}

const harvest: Order = { type: "sendExpedition", place: PLACE?.id ?? "" };
const COST = BALANCE.expedition.bands[PLACE?.band ?? 0]?.energy ?? 0;

describe("la première heure, tenue par le serveur", () => {
  it("naît à l'heure du serveur, et l'ordre rejoué ne remplit pas deux fois", async () => {
    const { deps, stateOf, put, order, time } = world();
    await handleState(deps, PLAYER);
    expect((await stateOf()).energyAt).toBe(BIRTH + PAUSE_MS);
    expect(leftOf(await stateOf())).toBe(HOUR_MS);
    await put({ tier: 4, energy: LOW });
    const reply = await order(1, harvest);
    expect(reply).toMatchObject({ outcome: { ok: true } });
    expect((await stateOf()).energy).toBe(COST > 0 ? BALANCE.energy.max : LOW);
    const once = await stateOf();
    expect(await order(1, harvest)).toMatchObject({ replayed: true });
    expect(await stateOf()).toEqual(once);
    time.now = BIRTH + WITHIN_MS;
    await handleState(deps, PLAYER);
    expect(inFirstHour(await stateOf())).toBe(false);
  });

  it("une heure envoyée par l'appareil n'allonge rien", async () => {
    const { deps, stateOf, order } = world();
    await handleState(deps, PLAYER);
    const far = BIRTH + 900 * DAY_MS;
    await order(
      2,
      { type: "harvest", taps: 1 },
      { now: far, energyAt: far, firstHour: { leftMs: far, endsBy: far } },
    );
    expect((await stateOf()).energyAt).toBe(BIRTH + PAUSE_MS);
    expect((await stateOf()).firstHour).toEqual({
      leftMs: HOUR_MS - PAUSE_MS,
      endsBy: BIRTH + WITHIN_MS,
    });
  });

  it("les mêmes visites, reçues à la même heure, donnent la même partie", async () => {
    const [left, right] = [world(), world()];
    for (const t of [left, right]) {
      for (const minute of [0, 1, 3, 50, 51, 400]) {
        t.time.now = BIRTH + minute * MINUTE;
        await handleState(t.deps, PLAYER);
      }
    }
    expect(await left.stateOf()).toEqual(await right.stateOf());
    expect(leftOf(await left.stateOf())).toBe(HOUR_MS - (1 + 2 + 2 + 1 + 2) * MINUTE);
  });

  it("trois minutes jouées, deux heures d'absence : il reste cinquante-cinq minutes", async () => {
    const { deps, stateOf, time } = world();
    for (const minute of [0, 1, 2, 3, 123]) {
      time.now = BIRTH + minute * MINUTE;
      await handleState(deps, PLAYER);
    }
    expect(leftOf(await stateOf())).toBe(55 * MINUTE);
    expect(inFirstHour(await stateOf())).toBe(true);
  });

  it("un retour à énergie basse : le premier ordre passe, sans visite avant", async () => {
    const { deps, stateOf, put, order, time } = world();
    await handleState(deps, PLAYER);
    time.now = BIRTH + 3 * MINUTE;
    await handleState(deps, PLAYER);
    time.now = BIRTH + 6 * MINUTE;
    await handleState(deps, PLAYER);
    await put({ tier: 4, energy: 0, energyAt: time.now });
    time.now += MINUTE;
    expect(await order(1, harvest)).toMatchObject({ outcome: { ok: true } });
    expect((await stateOf()).energy).toBe(BALANCE.energy.max - COST);
  });

  it("un ordre rejoué ne prend pas de temps, un ordre refusé est un signe de vie", async () => {
    const { deps, stateOf, order, time } = world();
    await handleState(deps, PLAYER);
    await order(1, { type: "harvest", taps: 1 });
    const once = await stateOf();
    time.now = BIRTH + 90 * MINUTE;
    expect(await order(1, { type: "harvest", taps: 1 })).toMatchObject({ replayed: true });
    expect(await stateOf()).toEqual(once);
    expect(await order(2, { type: "cancelHunt" })).toMatchObject({ outcome: { ok: false } });
    expect(leftOf(await stateOf())).toBe(HOUR_MS - PAUSE_MS);
    expect((await stateOf()).energyAt).toBe(time.now + PAUSE_MS);
  });

  it("deux appareils ne comptent pas double, même en même temps", async () => {
    const { deps, stateOf, order, time } = world();
    await handleState(deps, PLAYER);
    for (let minute = 1; minute <= 10; minute += 1) {
      time.now = BIRTH + minute * MINUTE;
      await Promise.all([
        handleState(deps, PLAYER),
        handleState(deps, PLAYER),
        order(minute, { type: "harvest", taps: 1 }),
      ]);
    }
    expect(leftOf(await stateOf())).toBe(50 * MINUTE);
  });

  it("vingt-quatre heures après la naissance, plus rien, même jamais revenu", async () => {
    const { deps, stateOf, time } = world();
    await handleState(deps, PLAYER);
    time.now = BIRTH + WITHIN_MS;
    await handleState(deps, PLAYER);
    expect((await stateOf()).firstHour).toBeNull();
    expect(inFirstHour(await stateOf())).toBe(false);
  });

  it("chaque mesure d'heure compte une fois (C-17)", async () => {
    const steady = Array.from({ length: 60 }, (_, index) => index + 1);
    const day = WITHIN_MS / MINUTE;
    for (const [minutes, counted] of [
      [[...steady, 90, 300], [{ hourUsed: 1 }]],
      [[1, 2, 123, 124], [{ hourBack: 1 }]],
      [[FIRST_HOUR_AWAY_MINUTES], []],
      [[FIRST_HOUR_AWAY_MINUTES + 1], [{ hourBack: 1 }]],
      [[1, day, day + 1, 2 * day], [{ hourLost: 1 }]],
    ] as const) {
      const { deps, kept, time } = world();
      await handleState(deps, PLAYER);
      for (const minute of minutes) {
        time.now = BIRTH + minute * MINUTE;
        await handleState(deps, PLAYER);
        await handleState(deps, PLAYER);
      }
      const all = kept.map(([before, after]) => firstHourMeasure(before, after, true));
      expect(all.filter((one) => Object.keys(one).length > 0)).toEqual(counted);
    }
  });

  it("compte un remplissage au départ d'une sortie, jamais un rappel ni après l'heure", () => {
    const before = { ...createPlayer(7, SEASON, BIRTH, { worldSeed: 27, slot: 0 }), energy: LOW };
    const trip = { type: "expedition" } as unknown as PlayerState["sorties"][number];
    const full = { ...before, energy: BALANCE.energy.max };
    const away = { ...full, sorties: [trip] };
    expect(refillMeasure(before, away)).toEqual({ hourRefill: 1 });
    expect(refillMeasure({ ...before, sorties: [trip] }, away)).toEqual({});
    expect(refillMeasure(before, { ...away, energy: LOW - 1 })).toEqual({});
    const later = { ...before, energyAt: before.now, firstHour: null };
    expect(refillMeasure(later, away)).toEqual({});
  });

  it("les mesures partent du serveur, par la porte du jeu", async () => {
    const [place] = visiblePlaces(27, 4);
    const at = START + 3 * DAY_MS + 3_600_000;
    const player = "10000000-0000-4000-8000-000000000001";
    const endsBy = at + DAY_MS / 2;
    const born = createPlayer(7, START, at - MINUTE, { worldSeed: 27, slot: 4 });
    const { presence } = stampPresence(born, at - 10 * MINUTE);
    for (const [change, gestures] of [
      [{ energyAt: at + MINUTE }, ["hourRefill"]],
      [{ energyAt: at - 1, firstHour: { leftMs: 0, endsBy } }, ["hourUsed"]],
      [{ energyAt: at - 1, firstHour: { leftMs: 1, endsBy: at } }, ["hourLost"]],
      [{ energyAt: at - 1, presence }, []],
    ] as const) {
      const ready = { ...born, tier: 4, energy: LOW, ...change };
      const etat = JSON.parse(serializeState(ready)) as unknown;
      const t = setup();
      t.states.set(player, { etat, version: 1 });
      const order: Order = { type: "sendExpedition", place: place?.id ?? "" };
      const sent = await t.post("ordre", { orderId: id(1), order });
      expect(sent.body).toMatchObject({ outcome: { ok: true } });
      await t.settle();
      const noted = (t.db.argsOf("noter_gestes") as { p_gestes: object }[]).map(
        ({ p_gestes }) => p_gestes,
      );
      const hours = noted.flatMap((one) => Object.entries(one));
      expect(hours.filter(([name]) => name.startsWith("hour"))).toEqual(
        gestures.map((gesture) => [gesture, 1]),
      );
    }
  });

  it("un départ ou un geste après une longue lecture n'est pas un retour (C-17)", async () => {
    const [place] = visiblePlaces(27, 4);
    const at = START + 3 * DAY_MS + 3_600_000;
    const player = "10000000-0000-4000-8000-000000000001";
    const born = createPlayer(7, START, at - 8 * MINUTE, { worldSeed: 27, slot: 4 });
    const { presence } = stampPresence(born, at - 7 * MINUTE);
    const etat = JSON.parse(
      serializeState({ ...born, tier: 4, energyAt: at - 1, presence }),
    ) as unknown;
    const order: Order = { type: "sendExpedition", place: place?.id ?? "" };
    for (const [route, body, counted] of [
      ["etat", {}, 0],
      ["etat", { retour: "oui" }, 0],
      ["ordre", { orderId: id(1), order }, 0],
      ["etat", { retour: true }, 1],
    ] as const) {
      const t = setup();
      t.states.set(player, { etat, version: 1 });
      expect((await t.post(route, body)).status).toBe(200);
      await t.post(route, body);
      await t.settle();
      const noted = t.db.argsOf("noter_gestes") as { p_gestes: object }[];
      const backs = noted.filter(({ p_gestes }) => "hourBack" in p_gestes);
      expect(backs, `${route} ${JSON.stringify(body)}`).toHaveLength(counted);
    }
  });

  it("une partie née avant la règle garde son rythme", async () => {
    const { deps, stateOf, put, time } = world();
    await handleState(deps, PLAYER);
    await put({ energy: 2, energyAt: BIRTH, firstHour: null });
    time.now = BIRTH + BALANCE.energy.regenSeconds * 1000;
    await handleState(deps, PLAYER);
    expect((await stateOf()).energy).toBe(3);
    expect(inFirstHour(advance(await stateOf(), time.now).state)).toBe(false);
  });
});

describe("la récolte automatique d'une absence se compte (C-17, ADR 0236)", () => {
  it("un retour, récolte automatique allumée, compte ses récoltes ; éteinte, ou sans absence, rien", () => {
    const born = createPlayer(7, SEASON, BIRTH, { worldSeed: 27, slot: 4 });
    const resources = { sugar: 0, bricks: 0, proteins: 0 };
    const left = stampPresence(
      {
        ...born,
        ...{ tier: 4, autoHarvest: true, autoNext: PLACE?.id ?? null, resources },
        ...{ firstHour: null, energyAt: BIRTH },
      },
      BIRTH,
    );
    const back = advance(left, BIRTH + 8 * 3_600_000).state;
    const trips = back.counters.mapHarvests - left.counters.mapHarvests;
    expect(trips).toBeGreaterThan(
      (BALANCE.energy.max - BALANCE.energy.autoKept) / BALANCE.energy.perPoint,
    );
    expect(autoBackMeasure(left, back, true)).toEqual({ autoBack: 1, autoBackTrips: trips });
    expect(autoBackMeasure(left, { ...left, now: back.now }, true)).toEqual({ autoBack: 1 });
    expect(autoBackMeasure(left, back, false)).toEqual({});
    expect(autoBackMeasure({ ...left, autoHarvest: false }, back, true)).toEqual({});
    const soon = left.now + FIRST_HOUR_AWAY_MINUTES * MINUTE;
    expect(autoBackMeasure(left, { ...back, now: soon }, true)).toEqual({});
  });

  it("la visite d'un retour l'envoie avec les autres comptes", async () => {
    const at = START + 3 * DAY_MS + 3_600_000;
    const player = "10000000-0000-4000-8000-000000000001";
    const born = createPlayer(7, START, at - 60 * MINUTE, { worldSeed: 27, slot: 4 });
    const home = stampPresence({ ...born, tier: 4, autoHarvest: true, firstHour: null }, born.now);
    const etat = JSON.parse(serializeState({ ...home, energyAt: born.now })) as unknown;
    const t = setup();
    t.states.set(player, { etat, version: 1 });
    expect((await t.post("etat", { retour: true })).status).toBe(200);
    await t.settle();
    const noted = t.db.argsOf("noter_gestes") as { p_gestes: object }[];
    expect(noted.map(({ p_gestes }) => p_gestes)).toContainEqual({ autoBack: 1 });
  });
});
