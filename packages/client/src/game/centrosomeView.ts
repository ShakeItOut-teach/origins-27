import {
  MICRO,
  birthSchedule,
  birthUpkeep,
  closedRanks,
  maxTrainable,
  trainingCost,
  trainingRefusal,
  troopForce,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { RESOURCE_IDS, TRAIN_COUNT_MAX, TROOP_ROLE_KEYS } from "@o27/data";
import type { Gesture, Order, TroopId } from "@o27/data";
import { growingOf } from "./army";
import { birthHoles, sendBirths } from "./centrosome";
import { legendOf, line, organelleIcon } from "./facts";
import type { FactIcon, LegendEntry } from "./facts";
import { noteGesture } from "./gestures";
import { sheetLegend, sheetShownFor } from "./sheetLegend";
import { withinRange } from "./sliderCount";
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

export function birthLimit(state: PlayerState, troop: TroopId): number {
  return Math.min(TRAIN_COUNT_MAX, maxTrainable(state, troop, 100));
}

export function birthCount(state: PlayerState, troop: TroopId, asked: Asked): number {
  return withinRange(asked.count, { min: 1, max: birthLimit(state, troop) });
}

export function askedBefore(
  state: PlayerState,
  troop: TroopId,
  now: Asked,
  kept: Asked | null,
  count: number,
): Asked {
  if (now.by !== "slid") return now;
  return kept !== null && birthCount(state, troop, kept) === count ? kept : { count, by: "slid" };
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
  readonly said: string;
  readonly short: boolean;
}

export function hungerWith(
  state: PlayerState,
  troop: TroopId | null,
  asked: Asked,
  lang: Lang,
): Hunger | null {
  const count = troop === null || asked.by === "one" ? 0 : birthCount(state, troop, asked);
  const counted = troop !== null && trainingRefusal(state, troop, count) === null;
  const { perHour, outruns } = birthUpkeep(state, troop, counted ? count : 0);
  if (perHour <= 0) return null;
  const say = (write: typeof formatPerHour): string =>
    fillText(translate(lang, "centro.perHour"), { n: write(perHour, lang) });
  return {
    text: say(perHour < LONG_HUNGER ? formatPerHour : formatShort),
    said: say(formatPerHour),
    short: outruns,
  };
}

export interface Growth {
  readonly count: number;
  readonly d: string;
  readonly at: string;
}

export function growthOf(state: PlayerState, troop: TroopId, lang: Lang): Growth | null {
  const count = growingOf(state).get(troop);
  const last = birthSchedule(state)
    .filter((batch) => batch.troop === troop)
    .at(-1);
  if (count === undefined || last === undefined) return null;
  return { count, ...birthHoles(last.endsAt, state.now, lang) };
}

export function touchClosed(): void {
  noteGesture("lockedTroops");
}

export function turnFold(
  open: boolean,
  gesture: "oldTroops" | "closedTroops" | "upgradeShown",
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

export function centrosomeSheetLegend(
  state: PlayerState,
  picked: TroopId | null,
  lang: Lang,
): LegendEntry[] {
  const shown = sheetShownFor(state, "nursery");
  const cost = picked === null ? null : trainingCost(picked, 1);
  const icons: FactIcon[] = [];
  if (cost !== null)
    icons.push(...RESOURCE_IDS.filter((id) => id !== "sugar" && cost[id] > 0).map(line));
  if (state.trainingQueue.length > 0) icons.push(line("queue"));
  if (isVisible("militaryResearch", state.tier)) icons.push(organelleIcon("reticulum"));
  if (shown.offer) icons.push(line("levelUp"));
  const births = legendOf(lang, icons, undefined, { queue: "centro.help.queue" });
  const named = ["sugar", "time", ...births.map((entry) => entry.id)];
  const sheet = sheetLegend(state, "nursery", lang, shown);
  return [...births, ...sheet.filter((entry) => !named.includes(entry.id))];
}
