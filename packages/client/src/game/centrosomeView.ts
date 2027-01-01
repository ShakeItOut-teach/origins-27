import {
  MICRO,
  birthUpkeep,
  closedRanks,
  lockedSize,
  maxTrainable,
  trainingCost,
  trainingRefusal,
  troopForce,
  troopShown,
} from "@o27/core";
import type { BirthUpkeep, PlayerState } from "@o27/core";
import { FIRST_TROOP_COUNT, RESOURCE_IDS, TRAIN_COUNT_MAX, TROOP_ROLE_KEYS } from "@o27/data";
import type { Gesture, Order, OrganelleId, ResourceId, TroopId } from "@o27/data";
import { roleOf } from "./army";
import type { ArmyLine } from "./army";
import { sendBirths } from "./centrosome";
import { legendOf, line, organelleIcon } from "./facts";
import type { FactIcon, LegendEntry } from "./facts";
import { centrosomeText } from "./centrosomeText";
import { noteGesture } from "./gestures";
import { sheetLegend } from "./sheetLegend";
import { withinRange } from "./sliderCount";
import { fillText, formatPerHour, formatShort } from "./text";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

export interface Asked {
  readonly count: number;
  readonly by: "offered" | "one" | "typed" | "slid";
}

export const AS_OFFERED: Asked = { count: Infinity, by: "offered" };
const FIRST_OFFERED: Asked = { count: FIRST_TROOP_COUNT, by: "offered" };

export const asOffered = (state: Pick<PlayerState, "tier">): Asked =>
  isVisible("map", state.tier) ? AS_OFFERED : FIRST_OFFERED;
export const ONE_BIRTH: Asked = { count: 1, by: "one" };

const ASKED_GESTURES: Readonly<Record<Asked["by"], Gesture>> = {
  offered: "birthOffered",
  one: "birthOne",
  typed: "birthTyped",
  slid: "birthSlid",
};

export function birthMax(state: PlayerState, troop: TroopId): number {
  const one = trainingRefusal(state, troop, 1) === null ? 1 : 0;
  return Math.min(TRAIN_COUNT_MAX, Math.max(one, maxTrainable(state, troop)));
}

export function birthLimit(state: PlayerState, troop: TroopId): number {
  return Math.min(TRAIN_COUNT_MAX, maxTrainable(state, troop, 100));
}

export function birthCount(state: PlayerState, troop: TroopId, asked: Asked): number {
  if (!troopShown(state, troop)) return 1;
  const max = asked.by === "offered" ? birthMax(state, troop) : birthLimit(state, troop);
  return withinRange(asked.count, { min: 1, max: Math.max(1, max) });
}

export function sendAsked(
  state: PlayerState,
  troop: TroopId,
  asked: Asked,
  onOrder: (order: Order) => void,
): void {
  noteGesture(ASKED_GESTURES[asked.by]);
  sendBirths(state, troop, asked.count, onOrder);
}

const LONG_HUNGER = 100_000 * MICRO;

export interface Hunger {
  readonly text: string;
  readonly said: string;
  readonly short: boolean;
}

function hungerOf(
  perHour: number,
  key: "centro.perHour" | "centro.addHour",
  lang: Lang,
): Pick<Hunger, "text" | "said"> {
  const say = (write: typeof formatPerHour): string =>
    fillText(centrosomeText(lang, key), { n: write(perHour, lang) });
  return {
    text: say(perHour < LONG_HUNGER ? formatPerHour : formatShort),
    said: say(formatPerHour),
  };
}

export function hungerNow(state: PlayerState, lang: Lang): Hunger | null {
  const { perHour, outruns } = birthUpkeep(state, null, 0);
  if (perHour <= 0) return null;
  return { ...hungerOf(perHour, "centro.perHour", lang), short: outruns };
}

export function hungerAdded(
  state: PlayerState,
  after: BirthUpkeep,
  allowed: boolean,
  lang: Lang,
): Hunger {
  const now = birthUpkeep(state, null, 0);
  return {
    ...hungerOf(after.perHour - now.perHour, "centro.addHour", lang),
    short: allowed ? after.outruns : now.outruns,
  };
}

export function hungerMore(state: PlayerState, troop: TroopId, count: number, lang: Lang): Hunger {
  const allowed = trainingRefusal(state, troop, count) === null;
  return hungerAdded(state, birthUpkeep(state, troop, count), allowed, lang);
}

export function notePick(lines: readonly ArmyLine[], troop: TroopId): void {
  const levels = lines.flatMap((line) => line.levels);
  const open = levels.some((level) => level.troop === troop && level.open);
  noteGesture("troopSheet");
  if (!open) noteGesture("lockedTroops");
  else if (!lines.some((line) => line.lead === troop)) noteGesture("oldTroops");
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
  | "levels"
  | "closed"
  | "locked";

export function showsDefense(state: PlayerState): boolean {
  return isVisible("defense", state.tier);
}

export interface HelpSeen {
  readonly picked: TroopId | null;
  readonly short: boolean;
}

function showsRole(state: PlayerState, troop: TroopId): boolean {
  if (!troopShown(state, troop) || TROOP_ROLE_KEYS[troop] === null) return false;
  return roleOf(troop) !== "defend" || showsDefense(state);
}

export function helpItems(state: PlayerState, seen: HelpSeen): HelpItem[] {
  const { picked, short } = seen;
  const here = troopForce(state).count > 0;
  const shown: readonly (readonly [HelpItem, boolean])[] = [
    ["nursery", true],
    ["head", here],
    ["upkeep", true],
    ["short", short],
    ["attack", true],
    ["defense", showsDefense(state)],
    ["role", picked !== null && showsRole(state, picked)],
    ["birth", true],
    ["cost", true],
    ["pick", true],
    ["levels", true],
    ["closed", closedRanks(state).length > 0],
    ["locked", lockedSize(state) > 0],
  ];
  return shown.flatMap(([item, visible]) => (visible ? [item] : []));
}

export const paidIcons = (cost: Readonly<Record<ResourceId, number>>): FactIcon[] =>
  RESOURCE_IDS.filter((id) => id !== "sugar" && cost[id] > 0).map(line);

export function sheetAfter(
  state: PlayerState,
  organelle: OrganelleId,
  lang: Lang,
  icons: readonly FactIcon[],
): LegendEntry[] {
  const own = legendOf(lang, icons);
  const named = ["sugar", "time", ...own.map((entry) => entry.id)];
  const sheet = sheetLegend(state, organelle, lang);
  return [...own, ...sheet.filter((entry) => !named.includes(entry.id))];
}

export function centrosomeSheetLegend(
  state: PlayerState,
  picked: TroopId | null,
  lang: Lang,
): LegendEntry[] {
  const closed = picked !== null && !troopShown(state, picked);
  const cost = picked === null || closed ? null : trainingCost(picked, 1);
  const icons = cost === null ? [] : paidIcons(cost);
  if (closed) icons.push(organelleIcon("reticulum"));
  return sheetAfter(state, "nursery", lang, icons);
}
