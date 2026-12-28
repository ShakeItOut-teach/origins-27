import {
  DAY_MS,
  advance,
  createPlayer,
  deserializeState,
  inFirstHour,
  serializeState,
  visiblePlaces,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, FIRST_HOUR_STAY_MINUTES } from "@o27/data";
import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createMemoryRepository } from "./memory";
import { firstHourMeasure, refillMeasure } from "./firstHourMeasure";
import { handleOrder, handleState } from "./service";
import type { ServerDeps } from "./service";
import { START, setup } from "./router-setup";

const SEASON = 1_800_000_000_000;
const BIRTH = SEASON + 2 * DAY_MS + 7_200_000;
const HOUR_MS = BALANCE.energy.firstRefillSeconds * 1000;
const PLAYER = "joueur-alice";
const [PLACE] = visiblePlaces(27, 0);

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
    expect((await stateOf()).energyAt).toBe(BIRTH + HOUR_MS);
    await put({ tier: 4, energy: 3 });
    const reply = await order(1, harvest);
    expect(reply).toMatchObject({ outcome: { ok: true } });
    expect((await stateOf()).energy).toBe(COST > 0 ? BALANCE.energy.max : 3);
    const once = await stateOf();
    expect(await order(1, harvest)).toMatchObject({ replayed: true });
    expect(await stateOf()).toEqual(once);
    time.now = BIRTH + HOUR_MS + 1;
    await handleState(deps, PLAYER);
    expect(inFirstHour(await stateOf())).toBe(false);
  });

  it("une heure envoyée par l'appareil n'allonge rien", async () => {
    const { deps, stateOf, order } = world();
    await handleState(deps, PLAYER);
    const far = BIRTH + 900 * DAY_MS;
    await order(2, { type: "harvest", taps: 1 }, { now: far, energyAt: far });
    expect((await stateOf()).energyAt).toBe(BIRTH + HOUR_MS);
  });

  it("des visites ou une seule après l'absence : la même partie", async () => {
    const often = world();
    const once = world();
    for (const t of [often, once]) {
      await handleState(t.deps, PLAYER);
      await t.put({ tier: 4, energy: 3 });
      await t.order(1, harvest);
    }
    for (let minute = 7; minute < 90; minute += 7) {
      often.time.now = BIRTH + minute * 60_000;
      await handleState(often.deps, PLAYER);
    }
    for (const t of [often, once]) {
      t.time.now = BIRTH + 90 * 60_000;
      await handleState(t.deps, PLAYER);
    }
    const { presence } = await once.stateOf();
    expect({ ...(await often.stateOf()), presence }).toEqual(await once.stateOf());
  });

  it("compte une seule fois qui est encore là à la fin (C-17)", async () => {
    for (const [minutes, gesture] of [
      [60, "hourStayed"],
      [60 + FIRST_HOUR_STAY_MINUTES, "hourStayed"],
      [61 + FIRST_HOUR_STAY_MINUTES, "hourLater"],
    ] as const) {
      const { deps, kept, time } = world();
      await handleState(deps, PLAYER);
      time.now = BIRTH + 30 * 60_000;
      await handleState(deps, PLAYER);
      time.now = BIRTH + minutes * 60_000;
      await handleState(deps, PLAYER);
      await handleState(deps, PLAYER);
      const counted = kept.map(([before, after]) => firstHourMeasure(before, after));
      expect(counted).toEqual([{}, {}, { [gesture]: 1 }, {}]);
    }
  });

  it("compte un remplissage au départ d'une sortie, jamais un rappel ni après l'heure", () => {
    const before = { ...createPlayer(7, SEASON, BIRTH, { worldSeed: 27, slot: 0 }), energy: 3 };
    const trip = { type: "expedition" } as unknown as PlayerState["sorties"][number];
    const full = { ...before, energy: BALANCE.energy.max };
    const away = { ...full, sorties: [trip] };
    expect(refillMeasure(before, away)).toEqual({ hourRefill: 1 });
    expect(refillMeasure({ ...before, sorties: [trip] }, away)).toEqual({});
    expect(refillMeasure(before, { ...away, energy: 2 })).toEqual({});
    const later = { ...before, energyAt: before.now };
    expect(refillMeasure(later, away)).toEqual({});
  });

  it("les deux mesures partent du serveur, par la porte du jeu", async () => {
    const [place] = visiblePlaces(27, 4);
    const at = START + 3 * DAY_MS + 3_600_000;
    const player = "10000000-0000-4000-8000-000000000001";
    for (const [energyAt, gesture] of [
      [at + 60_000, "hourRefill"],
      [at - 60_000, "hourStayed"],
    ] as const) {
      const born = createPlayer(7, START, at - 2 * 60_000, { worldSeed: 27, slot: 4 });
      const etat = JSON.parse(serializeState({ ...born, tier: 4, energy: 3, energyAt })) as unknown;
      const t = setup();
      t.states.set(player, { etat, version: 1 });
      const order: Order = { type: "sendExpedition", place: place?.id ?? "" };
      const sent = await t.post("ordre", { orderId: id(1), order });
      expect(sent.body).toMatchObject({ outcome: { ok: true } });
      await t.settle();
      const noted = (t.db.argsOf("noter_gestes") as { p_gestes: object }[]).map(
        ({ p_gestes }) => p_gestes,
      );
      expect(noted.filter((one) => JSON.stringify(one).includes("hour"))).toEqual([
        { [gesture]: 1 },
      ]);
    }
  });

  it("une partie née avant la règle garde son rythme", async () => {
    const { deps, stateOf, put, time } = world();
    await handleState(deps, PLAYER);
    await put({ energy: 2, energyAt: BIRTH });
    time.now = BIRTH + BALANCE.energy.regenSeconds * 1000;
    await handleState(deps, PLAYER);
    expect((await stateOf()).energy).toBe(3);
    expect(inFirstHour(advance(await stateOf(), time.now).state)).toBe(false);
  });
});
