import { DAY_MS, applyOrder, cellDistance, playerCell } from "@o27/core";
import type { PlayerState, QuestAlly } from "@o27/core";
import { describe, expect, it } from "vitest";
import { simulateHuman } from "./human";
import { HUMAN_TEN_A_DAY } from "./profiles";
import { questOrders } from "./quest-orders";

const TARGET = 5;

function evening(): PlayerState {
  const evenings: PlayerState[] = [];
  simulateHuman({
    ...{ ...HUMAN_TEN_A_DAY, days: 10, seed: 7, worldSeed: 27, slot: 4 },
    observe: {
      dayEnd: (state) => {
        evenings.push(state);
      },
    },
  });
  const last = evenings.at(-1);
  if (last === undefined) throw new Error("une partie attendue");
  return { ...last, sorties: [], move: null, nextRaidAt: null };
}

const state = evening();

function asked(id: "giveAlliance" | "nearAlly", toward?: QuestAlly): PlayerState {
  const more = toward === undefined ? {} : { toward };
  const quest = { id, target: TARGET, progress: 0, challenge: false, claimed: false, ...more };
  const day = Math.floor((state.now - state.seasonStart) / DAY_MS) + 1;
  const plenty = { sugar: 1e12, bricks: 1e12, proteins: 1e9 };
  return { ...state, resources: plenty, quests: { day, items: [quest] } };
}

describe("les robots font aussi les quêtes d'alliance (ADR 0244)", () => {
  it("donnent ce que la quête demande", () => {
    const ready = asked("giveAlliance");
    const orders = questOrders(ready);
    expect(orders).toHaveLength(1);
    expect(orders[0]?.type).toBe("donate");
  });

  it("avancent vers l'allié, d'un trajet que le jeu accepte", () => {
    const home = playerCell(state);
    const turn = Math.PI / 12;
    const ally = {
      x: Math.round(home.x * Math.cos(turn) - home.y * Math.sin(turn)),
      y: Math.round(home.x * Math.sin(turn) + home.y * Math.cos(turn)),
    };
    const ready = asked("nearAlly", { slot: 999, ...ally, fromX: home.x, fromY: home.y });
    const [order] = questOrders(ready);
    if (order?.type !== "moveCell") throw new Error("un trajet attendu");
    expect(applyOrder(ready, order, ready.now).ok).toBe(true);
    expect(cellDistance(home, ally) - cellDistance(order, ally)).toBeGreaterThanOrEqual(TARGET);
    expect(questOrders({ ...ready, resources: { sugar: 0, bricks: 0, proteins: 0 } })).toEqual([]);
  });

  it("rien à faire pour une quête finie ou d'une autre sorte", () => {
    const ready = asked("giveAlliance");
    const done = (ready.quests?.items ?? []).map((quest) => ({ ...quest, progress: TARGET }));
    expect(questOrders({ ...ready, quests: { day: 1, items: done } })).toEqual([]);
    expect(applyOrder(ready, { type: "claimQuest", index: 0 }, ready.now).ok).toBe(false);
  });
});
