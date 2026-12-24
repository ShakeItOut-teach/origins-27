import type { Quest } from "@o27/core";

export function questReady(quest: Quest): boolean {
  return !quest.claimed && quest.progress >= quest.target;
}

export interface QuestRow {
  readonly quest: Quest;
  readonly index: number;
}

export function readyFirst(quests: readonly Quest[]): number[] {
  const all = quests.map((_, index) => index);
  const isReady = (index: number): boolean => {
    const quest = quests[index];
    return quest !== undefined && questReady(quest);
  };
  return [...all.filter(isReady), ...all.filter((index) => !isReady(index))];
}

export function rowsIn(order: readonly number[], quests: readonly Quest[]): QuestRow[] {
  return order.flatMap((index) => {
    const quest = quests[index];
    return quest === undefined ? [] : [{ quest, index }];
  });
}
