import { QUEST_IDS } from "@o27/data";
import { isCount, isRecord } from "./save-guards";
import { isCoord } from "./save-parts";
import type { DailyQuests, Quest, QuestAlly } from "./types";

function broken(): never {
  throw new TypeError("sauvegarde invalide : quête");
}

function writeAlly({ slot, x, y, fromX, fromY }: QuestAlly): QuestAlly {
  return { slot, x, y, fromX, fromY };
}

function readAlly(value: unknown): QuestAlly {
  if (!isRecord(value)) return broken();
  const { slot, x, y, fromX, fromY } = value;
  if (!isCount(slot) || !isCoord(x) || !isCoord(y) || !isCoord(fromX) || !isCoord(fromY)) {
    return broken();
  }
  return { slot, x, y, fromX, fromY };
}

function readQuest(entry: unknown): Quest {
  if (!isRecord(entry)) return broken();
  const id = QUEST_IDS.find((known) => known === entry.id);
  const { target, progress, challenge, claimed } = entry;
  if (id === undefined || !isCount(target) || target < 1) return broken();
  if (!isCount(progress) || progress > target) return broken();
  if (typeof challenge !== "boolean" || typeof claimed !== "boolean") return broken();
  const quest = { id, target, progress, challenge, claimed };
  return id === "nearAlly" ? { ...quest, toward: readAlly(entry.toward) } : quest;
}

export function writeQuests(quests: DailyQuests | null): DailyQuests | null {
  if (quests === null) return null;
  return {
    day: quests.day,
    items: quests.items.map(({ id, target, progress, challenge, claimed, toward }) => ({
      ...{ id, target, progress, challenge, claimed },
      ...(toward === undefined ? {} : { toward: writeAlly(toward) }),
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
