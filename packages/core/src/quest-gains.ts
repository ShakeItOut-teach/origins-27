import type { QuestId } from "@o27/data";
import { cellsGained } from "./quest-approach";
import type { GameEvent, PlayerState, Quest } from "./types";

type Gain = (event: GameEvent) => number;

const once =
  (type: GameEvent["type"]): Gain =>
  (event) =>
    Number(event.type === type);

const GAINS: Partial<Readonly<Record<QuestId, Gain>>> = {
  openHeroChests: once("heroChestOpened"),
  takeGift: once("allianceGift"),
  boostBuild: (event) => Number(event.type === "boostUsed" && event.target === "construction"),
  startEvolution: (event) =>
    Number(event.type === "evolutionStarted") - Number(event.type === "evolutionUndone"),
  beatPredator: (event) =>
    Number(
      event.type === "huntReturned" && event.won && !event.cancelled && event.prey.startsWith("p:"),
    ),
  giveAlliance: (event) => (event.type === "allianceDonated" ? (event.count ?? 1) : 0),
  helpAllies: (event) => (event.type === "alliesHelped" ? event.count : 0),
  sayHello: (event) => Number(event.type === "allianceSaid" && event.hello),
  sendEmoji: (event) => Number(event.type === "allianceSaid" && event.emoji),
};

function approached(state: PlayerState, quest: Quest, event: GameEvent): number {
  if (event.type === "migrated") return quest.target;
  if (event.type !== "cellMoved" || quest.toward === undefined) return quest.progress;
  return Math.max(quest.progress, cellsGained(state, quest.toward, event));
}

export function playfulProgress(
  state: PlayerState,
  quest: Quest,
  event: GameEvent,
): number | undefined {
  if (quest.id === "nearAlly") return approached(state, quest, event);
  const gain = GAINS[quest.id];
  return gain === undefined ? undefined : quest.progress + gain(event);
}
