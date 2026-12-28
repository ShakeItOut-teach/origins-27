import { QUEST_IDS } from "@o27/data";
import { isCount, isRecord } from "./save-guards";
import type { DailyQuests, Quest } from "./types";

function broken(): never {
  throw new TypeError("sauvegarde invalide : quête");
}

function readQuest(entry: unknown): Quest {
  if (!isRecord(entry)) return broken();
  const id = QUEST_IDS.find((known) => known === entry.id);
  const { target, progress, challenge, claimed } = entry;
  if (id === undefined || !isCount(target) || target < 1) return broken();
  if (!isCount(progress) || progress > target) return broken();
  if (typeof challenge !== "boolean" || typeof claimed !== "boolean") return broken();
  return { id, target, progress, challenge, claimed };
}

export function writeQuests(quests: DailyQuests | null): DailyQuests | null {
  if (quests === null) return null;
  return {
    day: quests.day,
    items: quests.items.map(({ id, target, progress, challenge, claimed }) => ({
      ...{ id, target, progress, challenge, claimed },
    })),
  };
}

export function readQuests(value: unknown): DailyQuests | null {
  if (value === null) return null;
  if (!isRecord(value) || !isCount(value.day) || !Array.isArray(value.items)) {
    throw new TypeError("sauvegarde invalide : quêtes");
  }
  return { day: value.day, items: value.items.map(readQuest) };
}
