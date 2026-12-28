import {
  allianceToday,
  allianceView,
  allySpot,
  cellDistance,
  cellFree,
  donationsPerDay,
  moveOffer,
} from "@o27/core";
import type { PlayerState, Quest } from "@o27/core";
import type { Order } from "@o27/data";
import { affordable } from "./habits";

const AROUND = 3;

function giving(state: PlayerState, quest: Quest): Order | null {
  const tech = allianceView(state)?.recommended;
  const left = donationsPerDay(state) - allianceToday(state).donations;
  const count = Math.min(quest.target - quest.progress, left);
  return tech === null || tech === undefined || count < 1 ? null : { type: "donate", tech, count };
}

function nearing(state: PlayerState, quest: Quest): Order | null {
  const { toward } = quest;
  if (toward === undefined || state.move !== null || state.sorties.length > 0) return null;
  const from = { x: toward.fromX, y: toward.fromY };
  const ally = allySpot(state, toward);
  const total = cellDistance(from, ally);
  const part = (quest.target + 1) / Math.max(1, total);
  const aim = {
    x: Math.round(from.x + (ally.x - from.x) * part),
    y: Math.round(from.y + (ally.y - from.y) * part),
  };
  for (let dx = -AROUND; dx <= AROUND; dx++) {
    for (let dy = -AROUND; dy <= AROUND; dy++) {
      const cell = { x: aim.x + dx, y: aim.y + dy };
      if (total - cellDistance(cell, ally) < quest.target) continue;
      if (!cellFree(state, cell, state.now)) continue;
      if (affordable(state, moveOffer(state, cell).cost)) return { type: "moveCell", ...cell };
    }
  }
  return null;
}

export function questOrders(state: PlayerState): readonly Order[] {
  return (state.quests?.items ?? []).flatMap((quest) => {
    if (quest.progress >= quest.target) return [];
    const order =
      quest.id === "giveAlliance"
        ? giving(state, quest)
        : quest.id === "nearAlly"
          ? nearing(state, quest)
          : null;
    return order === null ? [] : [order];
  });
}
