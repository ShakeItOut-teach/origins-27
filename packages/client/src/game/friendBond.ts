import { humansBySlot } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { FRIENDS } from "@o27/data";
import type { FriendAnswered, FriendAsked, FriendsPageTextKey } from "@o27/data/friends-page";
import type { FriendsView } from "./friendsBook";
import { isVisible } from "./unlock";

export type FriendBond =
  | { readonly kind: "wait" | "unknown" | "sent" | "full" | "young" | "open" }
  | { readonly kind: "friend"; readonly id: number }
  | { readonly kind: "received"; readonly full: boolean };

export function canBeFriend(state: PlayerState, slot: number, isNamed: boolean): boolean {
  if (!isVisible("friends", state.tier) || slot === state.slot) return false;
  return isNamed || humansBySlot(state).has(slot);
}

export function friendBond(state: PlayerState, slot: number, view: FriendsView): FriendBond {
  if (view.status === "waiting") return { kind: "wait" };
  if (view.status === "failed") return { kind: "unknown" };
  const { friends, requests, sent } = view.page;
  const friend = friends.find((one) => one.slot === slot);
  if (friend !== undefined) return { kind: "friend", id: friend.id };
  if (requests === null || sent === null) return { kind: "unknown" };
  const full = friends.length >= FRIENDS.maxFriends;
  if (requests.some((one) => one.slot === slot)) return { kind: "received", full };
  if (sent.includes(slot)) return { kind: "sent" };
  if (full) return { kind: "full" };
  const card = humansBySlot(state).get(slot);
  return { kind: card !== undefined && card.tier < FRIENDS.countTier ? "young" : "open" };
}

export type FriendWord = FriendAsked | FriendAnswered | "failed";
export interface FriendSaid {
  readonly word: FriendWord;
  readonly over: FriendBond["kind"];
}

export interface FriendChoice {
  readonly act: "ask" | "answer" | "retry" | "end" | null;
  readonly text: FriendsPageTextKey | null;
  readonly note: FriendsPageTextKey | null;
  readonly off: boolean;
}

const UNANSWERED = "friends.end.failed";
const ENDS: Readonly<Partial<Record<FriendWord, FriendsPageTextKey>>> = {
  friend: "friends.news.befriended",
  refused: "friends.refused",
  none: "friends.ask.none",
  nobody: "friends.ask.nobody",
};
const STOPS: Readonly<Partial<Record<FriendWord, FriendsPageTextKey>>> = {
  full: "friends.ask.full",
  theyAreFull: "friends.ask.theyAreFull",
  tooYoung: "friends.ask.tooYoung",
  limit: "friends.ask.limit",
};
const LACKS = { full: "friends.ask.full", young: "friends.ask.tooYoung" } as const;

const told = (text: FriendsPageTextKey): FriendChoice => ({
  ...{ act: null, text, note: null, off: false },
});

function lackOf(bond: FriendBond): FriendsPageTextKey | null {
  if (bond.kind === "received") return bond.full ? LACKS.full : null;
  return bond.kind === "full" || bond.kind === "young" ? LACKS[bond.kind] : null;
}

export function friendChoice(bond: FriendBond, said: FriendSaid | null): FriendChoice {
  const end = said === null ? undefined : ENDS[said.word];
  if (end !== undefined) return told(end);
  if (bond.kind === "wait") return told("friends.taking");
  if (bond.kind === "sent") return told("friends.ask.sent");
  if (bond.kind === "friend") return { act: "end", text: null, note: null, off: false };
  if (bond.kind === "unknown") return { act: "retry", text: null, note: UNANSWERED, off: false };
  const stop = lackOf(bond) ?? (said === null ? undefined : STOPS[said.word]);
  const lost = said?.over === bond.kind ? UNANSWERED : null;
  return {
    act: bond.kind === "received" ? "answer" : "ask",
    text: bond.kind === "received" ? "friends.ask.received" : null,
    note: stop ?? lost,
    off: stop !== undefined,
  };
}
