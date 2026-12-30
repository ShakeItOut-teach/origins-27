import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import { boostsKept } from "./boost";
import {
  SAVE_VERSION,
  advance,
  applyOrder,
  deserializeState,
  partySize,
  serializeState,
  visiblePlaces,
} from "./index";
import type { PlayerState } from "./index";
import { findPredator } from "./predators";
import {
  inHalfPoints,
  inWholePoints,
  renumbered,
  inThisVersion,
  withExperience,
  withSingleSorties,
  withoutCounter,
} from "./save-former.fixture";
import { SAVE_V37 } from "./saves-heros.fixture";
import { RECALLED_TRIP, SAVE_V33_RAID, SAVE_V33_TAMING, SAVE_V34 } from "./saves-sorties.fixture";
import { firstSortie, sortieArrival } from "./sorties";

const HOUR = 3_600_000;

interface Former {
  readonly expedition: Record<string, unknown>;
  readonly hunt: Record<string, unknown> | null;
  readonly raid: Record<string, unknown> | null;
  readonly taming: number | null;
}

const former = (save: string): Former => JSON.parse(inHalfPoints(save)) as Former;

function beastPrize(save: string, hunt: Record<string, unknown> | null): number {
  const { worldSeed } = JSON.parse(save) as PlayerState;
  return findPredator(worldSeed, String(hunt?.prey), Number(hunt?.startedAt))?.proteins ?? 0;
}

function written(state: PlayerState): readonly unknown[] {
  return (JSON.parse(serializeState(state)) as { sorties: readonly unknown[] }).sorties;
}

function broken(change: (sorties: Record<string, unknown>[]) => unknown): string {
  const raw = JSON.parse(SAVE_V34) as { sorties: Record<string, unknown>[] };
  return JSON.stringify({ ...raw, sorties: change(raw.sorties) });
}

describe("les sorties en cours d'une partie de la version 33 (B-20, ADR 0161)", () => {
  it("la récolte et l'apprivoisement en route deviennent deux sorties, la bête simplement chassée", () => {
    const before = former(SAVE_V33_TAMING);
    const state = deserializeState(SAVE_V33_TAMING);
    expect(state.version).toBe(SAVE_VERSION);
    expect(state.sorties.map((sortie) => sortie.type)).toEqual(["hunt", "expedition"]);
    expect(firstSortie(state, "expedition")).toEqual({ type: "expedition", ...before.expedition });
    expect(before.taming).toBe(0);
    const proteins = beastPrize(SAVE_V33_TAMING, before.hunt);
    expect(proteins).toBeGreaterThan(0);
    expect(written(state)[0]).toEqual({
      type: "hunt",
      ...before.hunt,
      proteins,
      leader: "heros-coelacanthe",
    });
    const single = withSingleSorties(JSON.parse(serializeState(state)) as Record<string, unknown>);
    expect(single).toEqual({
      ...JSON.parse(inThisVersion(withExperience(withoutCounter(SAVE_V33_TAMING)))),
      version: SAVE_VERSION,
      taming: null,
      hunt: { ...before.hunt, proteins },
    });
  });

  it("l'attaque déjà jouée et la récolte rappelée rentrent toutes les deux", () => {
    const before = former(SAVE_V33_RAID);
    const state = deserializeState(SAVE_V33_RAID);
    const raid = firstSortie(state, "raid");
    expect(written(state)[0]).toEqual({
      type: "raid",
      ...before.raid,
      leader: "heros-coelacanthe",
    });
    expect(raid?.outcome?.battle).toBeDefined();
    expect(firstSortie(state, "expedition")?.cancelled).toBe(true);
    const home = advance(state, state.now + HOUR).state;
    expect(home.sorties).toEqual([]);
    const lost = raid?.outcome === null ? 0 : partySize(raid?.outcome.losses ?? state.troops);
    expect(home.troops.hunter + home.troops.armored + home.troops.swift).toBe(120 - lost);
  });

  it("la chasse et la récolte en route finissent dans la réserve, les cellules filles à la maison", () => {
    const state = deserializeState(SAVE_V33_TAMING);
    const hunt = firstSortie(state, "hunt");
    if (hunt === null) throw new Error("chasse attendue");
    const fighting = advance(state, hunt.arrivesAt).state;
    expect(fighting.counters.mapHarvests).toBe(state.counters.mapHarvests + 1);
    const struck = applyOrder(fighting, { type: "strikeHunt" }, hunt.arrivesAt);
    if (!struck.ok) throw new Error(struck.error);
    const home = advance(struck.state, hunt.returnsAt).state;
    expect(home.resources.proteins).toBeGreaterThan(struck.state.resources.proteins);
    expect(home).not.toHaveProperty("companion");
    expect(partySize(home.troops)).toBeGreaterThan(partySize(struck.state.troops));
    expect(home.sorties).toEqual([]);
  });

  it("une sortie abîmée est refusée, même d'une partie d'avant", () => {
    const raw = JSON.parse(SAVE_V33_TAMING) as Record<string, unknown>;
    for (const change of [{ expedition: 7 }, { hunt: undefined }, { raid: "r" }]) {
      expect(() => deserializeState(JSON.stringify({ ...raw, ...change }))).toThrow(TypeError);
    }
  });
});

describe("la liste des sorties dans la sauvegarde (version 34)", () => {
  it("trois sorties se relisent et se réécrivent à l'identique, sans apprivoisement", () => {
    const state: PlayerState = deserializeState(SAVE_V34);
    expect(state.sorties.map((sortie) => sortie.type)).toEqual(["hunt", "expedition", "hunt"]);
    const written = serializeState(state);
    const { companion, sorties, ...before } = JSON.parse(
      inThisVersion(withExperience(withoutCounter(SAVE_V34))),
    ) as Record<string, unknown>;
    expect(companion).toBeNull();
    const kept = (sorties as readonly Record<string, unknown>[]).map(({ taming, ...sortie }) =>
      taming === undefined ? sortie : { ...sortie, proteins: beastPrize(SAVE_V34, sortie) },
    );
    expect(JSON.parse(written)).toEqual({ ...before, sorties: kept, version: SAVE_VERSION });
    expect(deserializeState(written)).toEqual(state);
  });

  it("une récolte rappelée garde l'heure de retour prévue au départ, absente avant la version 38", () => {
    const recalled = SAVE_V37.replace('"sorties":[]', `"sorties":[${RECALLED_TRIP}]`);
    const save = renumbered(recalled, 37);
    const state = deserializeState(save);
    expect(serializeState(state)).toBe(save);
    const trip = firstSortie(state, "expedition");
    if (trip === null) throw new Error("récolte attendue");
    expect(sortieArrival(trip)).toBe(trip.startedAt + 300_000);
    const written = save.replace(',"plannedReturnsAt":1800782900000', "");
    const former = written
      .replace(',"donations":0,"helping":0}', "}")
      .replace(`"boostMs":${String(state.boostMs)}`, `"boosts":${String(boostsKept(state))}`);
    const old = deserializeState(
      inWholePoints(former).replace(`"version":${String(SAVE_VERSION)}`, '"version":37'),
    );
    expect(firstSortie(old, "expedition")).not.toHaveProperty("plannedReturnsAt");
    expect(serializeState(old)).toBe(written);
    for (const bad of ["-1", "1.5", '"demain"', "null"]) {
      expect(() => deserializeState(save.replace("1800782900000", bad))).toThrow(TypeError);
    }
  });

  it("une récolte automatique rappelée se relit et se réécrit à l'identique (B-20)", () => {
    const ordered = (state: PlayerState, order: Order, now = state.now): PlayerState => {
      const result = applyOrder(state, order, now);
      if (!result.ok) throw new Error(result.error);
      return result.state;
    };
    const home = deserializeState(SAVE_V37);
    const [place] = visiblePlaces(home.worldSeed, home.slot);
    if (place === undefined) throw new Error("lieu attendu");
    const automatic = ordered(home, { type: "setAutoHarvest", on: true });
    const sent = ordered(automatic, { type: "sendExpedition", place: place.id });
    const back = firstSortie(sent, "expedition")?.returnsAt ?? 0;
    const relaunched = advance(sent, back).state;
    const out = firstSortie(relaunched, "expedition");
    expect(out).toMatchObject({ auto: true, cancelled: false, startedAt: back });
    const recalled = ordered(relaunched, { type: "cancelExpedition" }, back + 5_000);
    expect(firstSortie(recalled, "expedition")).toMatchObject({
      auto: true,
      cancelled: true,
      plannedReturnsAt: out?.returnsAt,
    });
    const text = serializeState(recalled);
    expect(serializeState(deserializeState(text))).toBe(text);
  });

  it("une partie écrite avec une demi-milliseconde se relit et son groupe rentre (B-20)", () => {
    type Raw = Record<string, unknown>;
    const late = (group: unknown): unknown => {
      if (group === null || group === undefined) return group;
      const { arrivesAt, resolveAt } = group as Record<string, number>;
      if (arrivesAt === undefined || resolveAt === undefined) return group;
      return { ...group, arrivesAt: arrivesAt + 0.5, resolveAt: resolveAt + 0.5 };
    };
    for (const save of [SAVE_V33_TAMING, SAVE_V33_RAID, SAVE_V34]) {
      const raw = JSON.parse(save) as Raw;
      const halved = Array.isArray(raw.sorties)
        ? { ...raw, sorties: raw.sorties.map(late) }
        : { ...raw, hunt: late(raw.hunt), raid: late(raw.raid) };
      expect(JSON.stringify(halved)).not.toBe(save);
      const state = deserializeState(JSON.stringify(halved));
      expect(state).toEqual(deserializeState(save));
      expect(advance(state, state.now + 12 * HOUR).state.sorties).toEqual([]);
    }
  });

  it("une liste abîmée est refusée", () => {
    for (const text of [
      broken(() => null),
      broken(() => ({})),
      broken(() => [7]),
      broken(([one]) => [one, one]),
      broken(([one, ...rest]) => [{ ...one, type: "walk" }, ...rest]),
      broken(([one, ...rest]) => [{ ...one, leader: "heros-dragon" }, ...rest]),
      broken(([one, ...rest]) => [{ ...one, returnsAt: "demain" }, ...rest]),
      broken(([one, ...rest]) => [{ ...one, arrivesAt: 0.25 }, ...rest]),
      broken(([one, two, three]) => [one, { ...two, auto: false }, three]),
    ]) {
      expect(() => deserializeState(text)).toThrow(TypeError);
    }
  });
});
