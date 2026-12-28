import { MICRO, applyOrder, createPlayer } from "@o27/core";
import type { GameEvent, PlayerState, RewardChest } from "@o27/core";
import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import { addLoot, keptQuests, lootOf, openAllChests } from "./chestLoot";

const chest: RewardChest = {
  kind: "leviathan",
  at: 0,
  level: 0,
  sugar: 3 * MICRO,
  bricks: 0,
  proteins: MICRO,
  energy: 2,
  boosts: 1,
};

describe("ce qu'un coffre a donné", () => {
  it("un coffre gagné, lu dans ce que rend le moteur", () => {
    const state = { ...createPlayer(1, 0, 1000), tier: 4, chests: [chest] };
    const result = applyOrder(state, { type: "openReward", index: 0 }, 1000);
    expect(result.ok && lootOf(result.events)).toEqual({
      sugar: 3 * MICRO,
      bricks: 0,
      proteins: MICRO,
      energy: 2,
      boosts: 1,
    });
  });

  it("le coffre d'une quête compte en unités : il est remis en millionièmes", () => {
    const events = [
      { type: "chestOpened", at: 0, index: 0, challenge: false, loot: { sugar: 5, energy: 1 } },
    ] as unknown as GameEvent[];
    expect(lootOf(events)).toEqual({
      sugar: 5 * MICRO,
      bricks: 0,
      proteins: 0,
      energy: 1,
      boosts: 0,
    });
  });

  it("le cadeau d'alliance porte son énergie à part", () => {
    const loot = { sugar: MICRO, bricks: 0, proteins: 0 };
    const events = [{ type: "allianceGift", at: 0, loot, energy: 3 }] as unknown as GameEvent[];
    expect(lootOf(events)).toEqual({ ...loot, energy: 3, boosts: 0 });
  });

  it("rien d'ouvert : rien à montrer", () => {
    expect(lootOf([])).toBeNull();
  });
});

describe("les quêtes oubliées gardées en coffres (QV-10)", () => {
  it("compte les coffres de quête et de défi gagnés, rien d'autre", () => {
    const earned = (kind: string) => ({ type: "chestEarned", at: 0, kind });
    const events = [earned("quest"), earned("challenge"), earned("leviathan")];
    expect(keptQuests(events as unknown as GameEvent[])).toBe(2);
    expect(keptQuests([])).toBe(0);
  });
});

describe("plusieurs coffres ouverts d'un geste (QV-09)", () => {
  it("ce qu'ils ont donné s'additionne, rien ne se perd", () => {
    const one = { sugar: 3, bricks: 0, proteins: 1, energy: 2, boosts: 1 };
    const two = { sugar: 1, bricks: 4, proteins: 0, energy: 0, boosts: 2 };
    expect(addLoot(one, two)).toEqual({ sugar: 4, bricks: 4, proteins: 1, energy: 2, boosts: 3 });
  });

  it("les coffres de héros aussi s'additionnent, même quand un seul coffre en contient", () => {
    const plain = { sugar: 1, bricks: 0, proteins: 0, energy: 0, boosts: 0 };
    const top = { ...plain, heroChests: 5 };
    expect(addLoot(top, { ...plain, heroChests: 4 }).heroChests).toBe(9);
    expect(addLoot(top, plain).heroChests).toBe(5);
    expect(addLoot(plain, top).heroChests).toBe(5);
    expect(addLoot(plain, plain)).not.toHaveProperty("heroChests");
  });

  it("« Tout ouvrir » annonce autant de coffres de héros que le moteur en donne", () => {
    const league = (heroChests: number): RewardChest => ({ ...chest, kind: "league", heroChests });
    let state: PlayerState = {
      ...createPlayer(1, 0, 1000),
      tier: 7,
      chests: [chest, league(5), chest, league(3)],
    };
    const before = state.heroes.chests;
    const send = (order: Order) => {
      const result = applyOrder(state, order, 1000);
      if (result.ok) state = result.state;
      return result;
    };
    expect(openAllChests(send, 4)).toMatchObject({ loot: { heroChests: 8 }, count: 4 });
    expect(state.heroes.chests - before).toBe(8);
  });

  it("chaque coffre part par son propre ordre, et le moteur les vide tous", () => {
    let state: PlayerState = {
      ...createPlayer(1, 0, 1000),
      tier: 4,
      chests: [chest, chest, chest],
    };
    const sent: Order[] = [];
    const send = (order: Order) => {
      sent.push(order);
      const result = applyOrder(state, order, 1000);
      if (result.ok) state = result.state;
      return result;
    };
    expect(openAllChests(send, 3)).toMatchObject({
      loot: { sugar: 9 * MICRO, energy: 6, boosts: 3 },
      count: 3,
    });
    expect(sent).toHaveLength(3);
    expect(state.chests).toHaveLength(0);
  });

  it("s'arrête au premier refus, sans rien inventer", () => {
    const state = { ...createPlayer(1, 0, 1000), tier: 4, chests: [chest] };
    const send = (order: Order) => applyOrder(state, order, 1000);
    expect(
      openAllChests((order) => applyOrder({ ...state, chests: [] }, order, 1000), 2),
    ).toBeNull();
    expect(openAllChests(send, 1)).toMatchObject({ loot: { sugar: 3 * MICRO } });
  });

  it("trois demandés, deux ouverts : le compte dit deux", () => {
    let state: PlayerState = { ...createPlayer(1, 0, 1000), tier: 4, chests: [chest, chest] };
    const send = (order: Order) => {
      const result = applyOrder(state, order, 1000);
      if (result.ok) state = result.state;
      return result;
    };
    expect(openAllChests(send, 3)).toMatchObject({ loot: { energy: 4 }, count: 2 });
  });
});
