import { OTHER_QUEST_GESTURE, QUEST_GESTURES } from "@o27/data";
import type { QuestId } from "@o27/data";
import { acceptedOrder } from "./acceptedOrder";
import type { OrderReply } from "./service";

const NAMES: Partial<Readonly<Record<QuestId, string>>> = QUEST_GESTURES;

export function questMeasure(body: unknown, reply: OrderReply): Readonly<Record<string, number>> {
  const accepted = acceptedOrder(body, reply);
  if (accepted?.order.type !== "claimQuest") return {};
  const quest = accepted.state.quests?.items[accepted.order.index];
  if (quest === undefined || quest.challenge) return {};
  return { [NAMES[quest.id] ?? OTHER_QUEST_GESTURE]: 1 };
}
