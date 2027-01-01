import {
  aliveParty,
  cellsMissing,
  freeTroops,
  lockedIn,
  lockedSize,
  maxSpliced,
  partyOf,
  spliceNext,
  spliceOffer,
  spliceSchedule,
  spliceTop,
} from "@o27/core";
import type { CellsMissing, PlayerState } from "@o27/core";
import { TRAIN_COUNT_MAX, TROOP_IDS } from "@o27/data";
import type { Order, TroopId } from "@o27/data";
import { ARMY_ROLES, rankOf, roleOf, strongestFirst } from "./army";
import type { ArmyLine } from "./army";
import { birthHoles, leftText } from "./centrosome";
import type { BirthLine } from "./centrosome";
import { hungerAdded, paidIcons, sheetAfter, showsDefense } from "./centrosomeView";
import type { Asked, Hunger } from "./centrosomeView";
import type { LegendEntry } from "./facts";
import { withinRange } from "./sliderCount";
import type { Lang } from "./text";

const canSplice = (state: PlayerState, troop: TroopId): boolean =>
  spliceNext(state, troop) !== null;

export function spliceLines(state: PlayerState): ArmyLine[] {
  const ready = TROOP_IDS.filter((id) => canSplice(state, id));
  return ARMY_ROLES.flatMap((role) => {
    const levels = ready
      .filter((id) => roleOf(id) === role)
      .sort((one, other) => strongestFirst(other, one))
      .map((troop) => ({
        troop,
        rank: rankOf(troop),
        owned: freeTroops(state)[troop],
        growing: 0,
        locked: lockedIn(state, troop),
        open: true,
      }));
    const lead = (levels.find((level) => level.owned > 0) ?? levels[0])?.troop;
    const figure = levels.at(-1)?.troop;
    if (lead === undefined || figure === undefined) return [];
    const owned = levels.reduce((sum, level) => sum + level.owned, 0);
    return [{ role, lead, figure, open: true, owned, levels }];
  });
}

export function openingSplice(state: PlayerState, last: TroopId | null): TroopId | null {
  if (last !== null && canSplice(state, last) && freeTroops(state)[last] > 0) return last;
  const lines = spliceLines(state);
  return (lines.find((line) => line.owned > 0) ?? lines[0])?.lead ?? null;
}

export const spliceInto = (state: PlayerState, troop: TroopId, top: boolean): TroopId | null =>
  top ? spliceTop(state, troop) : spliceNext(state, troop);

export const reachesFar = (state: PlayerState): boolean =>
  TROOP_IDS.some((id) => spliceTop(state, id) !== spliceNext(state, id));

export const readyFor = (state: PlayerState, troop: TroopId): boolean =>
  state.organelles.spliceosome > 0 && freeTroops(state)[troop] > 0 && canSplice(state, troop);

export interface Splice {
  readonly troop: TroopId;
  readonly into: TroopId;
}

export function spliceMax(state: PlayerState, { troop, into }: Splice): number {
  const one = spliceOffer(state, troop, into, 1).refusal === null ? 1 : 0;
  return Math.min(TRAIN_COUNT_MAX, Math.max(one, maxSpliced(state, troop, into)));
}

export function spliceLimit(state: PlayerState, { troop, into }: Splice): number {
  return Math.min(TRAIN_COUNT_MAX, maxSpliced(state, troop, into, 100));
}

export function spliceCount(state: PlayerState, splice: Splice, asked: Asked): number {
  const max = asked.by === "offered" ? spliceMax(state, splice) : spliceLimit(state, splice);
  return withinRange(asked.count, { min: 1, max: Math.max(1, max) });
}

export type SpliceRefusalKind = "busy" | "price" | "posted" | CellsMissing;

export function spliceRefusalKind(
  state: PlayerState,
  { troop, into }: Splice,
  count: number,
): SpliceRefusalKind | null {
  const { refusal } = spliceOffer(state, troop, into, count);
  if (refusal === null) return null;
  if (refusal === "insufficient") return "price";
  if (refusal === "busy") return "busy";
  const missing = cellsMissing(state, partyOf({ [troop]: aliveParty(state)[troop] }));
  return missing === "none" && state.guards[troop] > 0 ? "posted" : missing;
}

export interface SpliceView {
  readonly cost: ReturnType<typeof spliceOffer>["cost"];
  readonly time: string;
  readonly hunger: Hunger | null;
}

export function spliceView(
  state: PlayerState,
  { troop, into }: Splice,
  count: number,
  lang: Lang,
): SpliceView {
  const { cost, durationMs, upkeep, refusal } = spliceOffer(state, troop, into, count);
  return {
    cost,
    time: leftText(durationMs, lang),
    hunger:
      freeTroops(state)[troop] > 0 ? hungerAdded(state, upkeep, refusal === null, lang) : null,
  };
}

export type SpliceHelpItem =
  | "role"
  | "attack"
  | "defense"
  | "then"
  | "levels"
  | "pick"
  | "top"
  | "cost"
  | "time"
  | "upkeep"
  | "short"
  | "locked";

export function spliceHelpItems(state: PlayerState, hunger: Hunger | null): SpliceHelpItem[] {
  const shown: readonly (readonly [SpliceHelpItem, boolean])[] = [
    ["role", true],
    ["attack", true],
    ["defense", showsDefense(state)],
    ["then", true],
    ["levels", true],
    ["pick", true],
    ["top", reachesFar(state)],
    ["cost", true],
    ["time", true],
    ["upkeep", hunger !== null],
    ["short", hunger?.short === true],
    ["locked", lockedSize(state) > 0],
  ];
  return shown.flatMap(([item, visible]) => (visible ? [item] : []));
}

export const spliceSheetLegend = (
  state: PlayerState,
  cost: SpliceView["cost"],
  lang: Lang,
): LegendEntry[] => sheetAfter(state, "spliceosome", lang, paidIcons(cost));

export function spliceQueue(state: PlayerState, lang: Lang, timeZone?: string): BirthLine[] {
  return spliceSchedule(state).map((batch, index) => ({
    troop: batch.into,
    from: batch.troop,
    count: batch.remaining,
    running: index === 0,
    holes: birthHoles(batch.endsAt, state.now, lang, timeZone),
  }));
}

export const spliceOrder = ({ troop, into }: Splice, count: number): Order => ({
  type: "transformTroop",
  troop,
  into,
  count,
});
