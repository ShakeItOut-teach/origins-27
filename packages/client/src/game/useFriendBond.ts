import type { PlayerState } from "@o27/core";
import { useEffect, useState, useSyncExternalStore } from "react";
import { canBeFriend, friendBond, friendChoice } from "./friendBond";
import type { FriendBond, FriendChoice, FriendSaid, FriendWord } from "./friendBond";
import type { FriendsBook, FriendsView } from "./friendsBook";

type Befriended = Extract<FriendBond, { kind: "friend" }>;
export type FriendMove = "ask" | "accept" | "refuse" | "retry";

export interface FriendLink {
  readonly choice: FriendChoice;
  readonly isFriend: boolean;
  readonly moving: FriendMove | null;
  readonly leads: boolean;
  readonly isGone: boolean;
  readonly hasMoved: boolean;
  readonly move: (move: FriendMove) => void;
  readonly end: () => Promise<boolean>;
}

const WAITING: FriendsView = { status: "waiting" };
const UNKNOWN: FriendBond = { kind: "unknown" };
const never = () => () => undefined;
const waiting = (): FriendsView => WAITING;

async function made(book: FriendsBook, slot: number, move: FriendMove): Promise<FriendWord | null> {
  if (move === "ask") return book.ask(slot);
  if (move !== "retry") return book.answer(slot, move === "accept");
  await book.open();
  return null;
}

const said = (word: FriendWord | null, over: FriendBond["kind"]): FriendSaid | null =>
  word === null || word === "sent" ? null : { word, over };

export function useFriendBond(asks: {
  readonly state: PlayerState;
  readonly slot: number;
  readonly isNamed: boolean;
  readonly book: FriendsBook | null;
  readonly onSeen: ((slot: number) => void) | undefined;
}): FriendLink | null {
  const { state, slot, isNamed, book, onSeen } = asks;
  const view = useSyncExternalStore(
    book?.subscribe ?? never,
    book?.read ?? waiting,
    book?.read ?? waiting,
  );
  const [word, setWord] = useState<FriendSaid | null>(null);
  const [moving, setMoving] = useState<FriendMove | null>(null);
  const [led, setLed] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);
  const [leaving, setLeaving] = useState<Befriended | null>(null);
  const isOpen = canBeFriend(state, slot, isNamed);
  const isRetrying = moving === "retry";
  const read = isOpen ? friendBond(slot, view) : null;
  const bond = leaving ?? (isRetrying && read?.kind === "wait" ? UNKNOWN : read);
  const received = bond?.kind === "received";
  useEffect(() => {
    if (received) onSeen?.(slot);
  }, [received, slot, onSeen]);
  if (book === null || bond === null) return null;
  return {
    choice: { ...friendChoice(bond, word), ...(isRetrying ? { note: null } : {}) },
    isFriend: bond.kind === "friend" || word?.word === "friend",
    ...{ moving, hasMoved },
    leads: received || led,
    isGone: word?.word === "nobody",
    move(move) {
      if (moving !== null) return;
      setMoving(move);
      setHasMoved(true);
      setWord(null);
      setLed(received);
      void made(book, slot, move).then((answer) => {
        setMoving(null);
        setWord(said(answer, bond.kind));
      });
    },
    async end() {
      if (bond.kind !== "friend") return false;
      setLeaving(bond);
      const ended = await book.end(bond.id);
      if (!ended) setLeaving(null);
      return ended;
    },
  };
}
