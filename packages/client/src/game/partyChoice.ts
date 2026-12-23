import { partyOf } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import type { Gesture, TroopId } from "@o27/data";
import { rowsOf } from "./army";

type Party = Readonly<Record<TroopId, number>>;

export type Shortcut = "all" | "third" | "just";
export type ChosenBy = Shortcut | "typed" | "slid" | "added" | "last";

export interface Choice {
  readonly by: ChosenBy;
  readonly party: Party;
}

const GESTURES: Readonly<Record<ChosenBy, Gesture | null>> = {
  all: "partyAll",
  third: "partyThird",
  just: "partyJust",
  typed: "partyTyped",
  slid: "partySlid",
  added: null,
  last: null,
};

export const choiceGesture = (by: ChosenBy): Gesture | null => GESTURES[by];

const same = (one: Party, other: Party): boolean => TROOP_IDS.every((id) => one[id] === other[id]);

function within(party: Party, troops: Party): Record<TroopId, number> {
  const kept = partyOf();
  for (const id of TROOP_IDS) kept[id] = Math.min(party[id], troops[id]);
  return kept;
}

export function thirdOf(troops: Party): Record<TroopId, number> {
  const third = partyOf();
  let left = Math.ceil(TROOP_IDS.reduce((sum, id) => sum + troops[id], 0) / 3);
  for (const id of TROOP_IDS) {
    third[id] = Math.floor(troops[id] / 3);
    left -= third[id];
  }
  const closest = rowsOf(troops).sort((one, other) => (troops[other] % 3) - (troops[one] % 3));
  for (const id of closest.slice(0, left)) third[id] += 1;
  return third;
}

export function shortcutParty(by: Shortcut, troops: Party, best: Party | null): Choice {
  if (by === "third") return { by, party: thirdOf(troops) };
  return { by, party: by === "just" && best !== null ? best : troops };
}

export function partyFor(choice: Choice, troops: Party): Record<TroopId, number> {
  if (choice.by === "all") return { ...troops };
  return choice.by === "third" ? thirdOf(troops) : within(choice.party, troops);
}

export function markOf(choice: Choice, troops: Party, best: Party | null): Shortcut | null {
  if (choice.by === "all" || choice.by === "third") return choice.by;
  if (choice.by !== "just" || best === null) return null;
  return same(partyFor(choice, troops), best) ? "just" : null;
}

export const undone = (kept: Choice, party: Party, troops: Party): Choice =>
  same(partyFor(kept, troops), party) ? kept : { by: "slid", party };

export interface Opening extends Choice {
  readonly recalled: boolean;
}

export function openingChoice(troops: Party, last: Party | null, best: Party | null): Opening {
  const party = last === null ? partyOf() : within(last, troops);
  const recalled = TROOP_IDS.some((id) => party[id] > 0);
  if (!recalled || same(party, troops)) return { by: "all", party: troops, recalled };
  if (same(party, thirdOf(troops))) return { by: "third", party, recalled };
  return { by: best !== null && same(party, best) ? "just" : "last", party, recalled };
}
