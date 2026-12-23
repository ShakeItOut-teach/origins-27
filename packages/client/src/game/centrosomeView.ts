import {
  MICRO,
  birthUpkeep,
  closedRanks,
  maxTrainable,
  netRate,
  trainingRefusal,
  troopForce,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { TRAIN_COUNT_MAX, TROOP_ROLE_KEYS } from "@o27/data";
import type { Gesture, Order, TroopId } from "@o27/data";
import { sendBirths, upkeepPerHour } from "./centrosome";
import { legendOf, line } from "./facts";
import type { FactIcon, LegendEntry } from "./facts";
import { noteGesture } from "./gestures";
import { sheetLegend, sheetShownFor } from "./sheetLegend";
import { fillText, formatPerHour, formatShort, translate } from "./text";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

export interface Asked {
  readonly count: number;
  readonly by: "one" | "typed" | "slid" | "max";
}

export const ONE_BIRTH: Asked = { count: 1, by: "one" };

const ASKED_GESTURES: Readonly<Record<Asked["by"], Gesture | null>> = {
  one: null,
  typed: "birthTyped",
  slid: "birthSlid",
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
  sendBirths(state, troop, asked.count, onOrder);
}

const LONG_HUNGER = 100_000 * MICRO;

export interface Hunger {
  readonly text: string;
  readonly short: boolean;
}

export function hungerWith(
  state: PlayerState,
  troop: TroopId | null,
  asked: Asked,
  lang: Lang,
): Hunger | null {
  const birth = troop !== null && trainingRefusal(state, troop, asked.count) === null;
  const more = birth ? birthUpkeep(state, troop, asked.count) : null;
  const added = asked.by === "one" ? 0 : (more?.addedPerHour ?? 0);
  const perHour = upkeepPerHour(state) + added;
  if (perHour <= 0) return null;
  const write = perHour < LONG_HUNGER ? formatPerHour : formatShort;
  return {
    text: fillText(translate(lang, "centro.perHour"), { n: write(perHour, lang) }),
    short: netRate(state, "sugar") < 0 || more?.outruns === true,
  };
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
  | "nursery"
  | "head"
  | "upkeep"
  | "short"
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

export interface HelpSeen {
  readonly picked: TroopId | null;
  readonly old: boolean;
  readonly hunger: Hunger | null;
}

export function helpItems(state: PlayerState, seen: HelpSeen): HelpItem[] {
  const { picked, hunger } = seen;
  const here = troopForce(state).count > 0;
  const shown: readonly (readonly [HelpItem, boolean])[] = [
    ["nursery", true],
    ["head", here],
    ["upkeep", hunger?.short !== true],
    ["short", hunger?.short === true],
    ["attack", true],
    ["defense", showsDefense(state)],
    ["role", picked !== null && TROOP_ROLE_KEYS[picked] !== null],
    ["birth", true],
    ["cost", true],
    ["pick", true],
    ["old", seen.old],
    ["closed", closedRanks(state).length > 0],
  ];
  return shown.flatMap(([item, visible]) => (visible ? [item] : []));
}

export function centrosomeSheetLegend(state: PlayerState, lang: Lang): LegendEntry[] {
  const waiting: FactIcon[] = state.trainingQueue.length > 0 ? [line("queue")] : [];
  const births = legendOf(lang, waiting, undefined, { queue: "centro.help.queue" });
  const named = ["sugar", "time", ...births.map((entry) => entry.id)];
  const sheet = sheetLegend(state, "nursery", lang, sheetShownFor(state, "nursery"));
  return [...births, ...sheet.filter((entry) => !named.includes(entry.id))];
}
