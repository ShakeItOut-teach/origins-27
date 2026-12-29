import { slotOf } from "@o27/core";
import type { PlayerState, Rival } from "@o27/core";
import { useContext, useEffect, useSyncExternalStore } from "react";
import { canBeFriend, friendBond } from "./friendBond";
import { Friends } from "./friendDesk";
import { sharedFriendsBook } from "./friendsBook";
import type { FriendsView } from "./friendsBook";
import { isOrderOpen } from "./unlock";

const WAITING: FriendsView = { status: "waiting" };
const never = () => () => undefined;
const waiting = (): FriendsView => WAITING;

export function useFriendRival(state: PlayerState, rival: Rival | null): boolean | null {
  const desk = useContext(Friends);
  const slot = rival?.human === true ? slotOf(rival.id) : null;
  const met = slot !== null && canBeFriend(state, slot, true);
  const isAsked = met && isOrderOpen("followHero", state.tier);
  const book = desk === null || !isAsked ? null : sharedFriendsBook(desk);
  const read = book?.read ?? waiting;
  const view = useSyncExternalStore(book?.subscribe ?? never, read, read);
  useEffect(() => {
    book?.visit();
  }, [book]);
  if (slot === null || book === null) return false;
  return view.status === "ready" ? friendBond(slot, view).kind === "friend" : null;
}
