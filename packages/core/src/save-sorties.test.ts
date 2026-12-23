import { describe, expect, it } from "vitest";
import { advance, applyOrder, deserializeState, partySize, serializeState } from "./index";
import type { PlayerState } from "./index";
import { withSingleSorties } from "./save-former.fixture";
import { SAVE_V33_RAID, SAVE_V33_TAMING, SAVE_V34 } from "./saves-sorties.fixture";
import { firstSortie } from "./sorties";

const HOUR = 3_600_000;

interface Former {
  readonly expedition: Record<string, unknown>;
  readonly hunt: Record<string, unknown> | null;
  readonly raid: Record<string, unknown> | null;
  readonly taming: number | null;
}

const former = (save: string): Former => JSON.parse(save) as Former;

function written(state: PlayerState): readonly unknown[] {
  return (JSON.parse(serializeState(state)) as { sorties: readonly unknown[] }).sorties;
}

function broken(change: (sorties: Record<string, unknown>[]) => unknown): string {
  const raw = JSON.parse(SAVE_V34) as { sorties: Record<string, unknown>[] };
  return JSON.stringify({ ...raw, sorties: change(raw.sorties) });
}

describe("les sorties en cours d'une partie de la version 33 (B-20, ADR 0161)", () => {
  it("la récolte et l'apprivoisement en route deviennent deux sorties, rien n'est perdu", () => {
    const before = former(SAVE_V33_TAMING);
    const state = deserializeState(SAVE_V33_TAMING);
    expect(state.version).toBe(35);
    expect(state.sorties.map((sortie) => sortie.type)).toEqual(["hunt", "expedition"]);
    expect(firstSortie(state, "expedition")).toEqual({ type: "expedition", ...before.expedition });
    expect(before.taming).toBe(0);
    expect(written(state)[0]).toEqual({
      type: "hunt",
      ...before.hunt,
      taming: 0,
      leader: "heros-coelacanthe",
    });
    expect(withSingleSorties(JSON.parse(serializeState(state)) as Record<string, unknown>)).toEqual(
      { ...JSON.parse(SAVE_V33_TAMING), version: 35 },
    );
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

  it("l'apprivoisement en route finit chez le joueur, la récolte dans sa réserve", () => {
    const state = deserializeState(SAVE_V33_TAMING);
    const hunt = firstSortie(state, "hunt");
    if (hunt === null) throw new Error("chasse attendue");
    const fighting = advance(state, hunt.arrivesAt).state;
    expect(fighting.counters.mapHarvests).toBe(state.counters.mapHarvests + 1);
    const struck = applyOrder(fighting, { type: "strikeHunt" }, hunt.arrivesAt);
    if (!struck.ok) throw new Error(struck.error);
    const home = advance(struck.state, hunt.returnsAt).state;
    expect(home.companion?.species).toBe(0);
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
  it("trois sorties se relisent et se réécrivent à l'identique", () => {
    const state: PlayerState = deserializeState(SAVE_V34);
    expect(state.sorties.map((sortie) => sortie.type)).toEqual(["hunt", "expedition", "hunt"]);
    const written = serializeState(state);
    expect(JSON.parse(written)).toEqual({ ...JSON.parse(SAVE_V34), version: 35 });
    expect(deserializeState(written)).toEqual(state);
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
      broken(([one, ...rest]) => [{ ...one, taming: -1 }, ...rest]),
      broken(([one, ...rest]) => [{ ...one, returnsAt: "demain" }, ...rest]),
      broken(([one, ...rest]) => [{ ...one, arrivesAt: 0.25 }, ...rest]),
      broken(([one, two, three]) => [one, { ...two, auto: false }, three]),
    ]) {
      expect(() => deserializeState(text)).toThrow(TypeError);
    }
  });
});
