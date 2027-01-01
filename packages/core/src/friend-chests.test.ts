import { elementTier } from "@o27/data";
import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  applyOrder,
  createPlayer,
  deserializeState,
  openHeroChests,
  serializeState,
} from "./index";
import type { GameEvent, PlayerState } from "./index";

const T0 = 1_800_000_000_000;
const TAKE: Order = { type: "takeFriendChests" };
const FRIENDS_TIER = elementTier("friends");

function player(tier = FRIENDS_TIER): PlayerState {
  const born = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  return { ...born, tier, heroes: { ...born.heroes, arrival: 0, chests: 3 } };
}

function opened(state: PlayerState, count: number): readonly [PlayerState, readonly GameEvent[]] {
  const step = openHeroChests(state, count);
  if ("error" in step) throw new Error(step.error);
  return [step.state, step.events.filter((event) => event.type === "heroChestOpened")];
}

function taken(state: PlayerState, friendChests: number): PlayerState {
  const result = applyOrder(state, TAKE, state.now, { friendChests });
  if (!result.ok) throw new Error(result.error);
  return result.state;
}

describe("prendre les coffres gagnés avec ses amis", () => {
  it("tous d'un coup, rangés avec les autres, sans rien changer d'autre", () => {
    const state = taken(player(), 1);
    const result = applyOrder(state, TAKE, T0, { friendChests: 11 });
    expect(result).toEqual({
      ok: true,
      state: { ...state, heroes: { ...state.heroes, chests: 15 } },
      events: [{ type: "heroChestsEarned", at: T0, count: 11 }],
    });
  });

  it.each([undefined, 0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    "rien à prendre (%s) : refusé, comme sur l'appareil qui ne sait pas",
    (friendChests) => {
      const given = friendChests === undefined ? {} : { friendChests };
      expect(applyOrder(player(), TAKE, T0, given)).toEqual({ ok: false, error: "noChest" });
    },
  );

  it("avant le palier des amis : refusé, même avec des coffres à prendre", () => {
    const young = { ...player(FRIENDS_TIER - 1), heroes: createPlayer(7, T0, T0).heroes };
    const refused = applyOrder(young, TAKE, T0, { friendChests: 1 });
    expect(refused).toEqual({ ok: false, error: "locked" });
  });

  it("choisir quand les prendre ne change aucun tirage", () => {
    const [, before] = opened(taken(player(), 4), 7);
    const [after] = opened(player(), 3);
    const [, late] = opened(taken(after, 4), 4);
    expect(late).toEqual(before.slice(3));
  });

  it("la partie garde sa forme : elle se relit telle quelle", () => {
    const state = taken(player(), 2);
    expect(deserializeState(serializeState(state))).toEqual(state);
  });
});
