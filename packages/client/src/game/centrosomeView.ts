import { closedRanks, maxTrainable, trainingRefusal, troopForce } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { TRAIN_COUNT_MAX, TROOP_ROLE_KEYS } from "@o27/data";
import type { Gesture, Order, TroopId } from "@o27/data";
import { countOf } from "./birthCount";
import { sendBirths } from "./centrosome";
import { legendOf, line } from "./facts";
import type { FactIcon, LegendEntry } from "./facts";
import { noteGesture } from "./gestures";
import { sheetLegend, sheetShownFor } from "./sheetLegend";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

export interface Asked {
  readonly text: string;
  readonly by: "one" | "typed" | "max";
}

export const ONE_BIRTH: Asked = { text: "1", by: "one" };

const ASKED_GESTURES: Readonly<Record<Asked["by"], Gesture | null>> = {
  one: null,
  typed: "birthTyped",
  max: "birthLotMax",
};

export function birthMax(state: PlayerState, troop: TroopId): number {
  const one = trainingRefusal(state, troop, 1) === null ? 1 : 0;
  return Math.min(TRAIN_COUNT_MAX, Math.max(one, maxTrainable(state, troop)));
}

export function sendAsked(
  state: PlayerState,
  troop: TroopId,
  asked: Asked,
  onOrder: (order: Order) => void,
): void {
  const gesture = ASKED_GESTURES[asked.by];
  if (gesture !== null) noteGesture(gesture);
  sendBirths(state, troop, countOf(asked.text), onOrder);
}

export function touchClosed(): void {
  noteGesture("lockedTroops");
}

export function turnFold(
  open: boolean,
  gesture: "oldTroops" | "closedTroops",
  onOpen: (open: boolean) => void,
): void {
  if (!open) noteGesture(gesture);
  onOpen(!open);
}

export type HelpItem =
  | "head"
  | "upkeep"
  | "owned"
  | "attack"
  | "defense"
  | "role"
  | "birth"
  | "cost"
  | "pick"
  | "old"
  | "closed";

export function showsDefense(state: PlayerState): boolean {
  return isVisible("defense", state.tier);
}

export function helpItems(state: PlayerState, picked: TroopId | null, hasOld: boolean): HelpItem[] {
  const here = troopForce(state).count > 0;
  const shown: readonly (readonly [HelpItem, boolean])[] = [
    ["head", here],
    ["upkeep", true],
    ["owned", here],
    ["attack", true],
    ["defense", showsDefense(state)],
    ["role", picked !== null && TROOP_ROLE_KEYS[picked] !== null],
    ["birth", true],
    ["cost", true],
    ["pick", true],
    ["old", hasOld],
    ["closed", closedRanks(state).length > 0],
  ];
  return shown.flatMap(([item, visible]) => (visible ? [item] : []));
}

export function centrosomeSheetLegend(state: PlayerState, lang: Lang): LegendEntry[] {
  const waiting: FactIcon[] = [];
  if (state.training !== null) waiting.push(line("time"));
  if (state.trainingQueue.length > 0) waiting.push(line("queue"));
  const births = legendOf(lang, waiting, undefined, { queue: "centro.help.queue" });
  const named = ["sugar", ...births.map((entry) => entry.id)];
  const sheet = sheetLegend(state, "nursery", lang, sheetShownFor(state, "nursery"));
  return [...births, ...sheet.filter((entry) => !named.includes(entry.id))];
}
