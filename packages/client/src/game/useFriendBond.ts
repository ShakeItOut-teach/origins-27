import type { PlayerState } from "@o27/core";
import { useEffect, useState, useSyncExternalStore } from "react";
import { canBeFriend, friendBond, friendChoice } from "./friendBond";
import type { FriendBond, FriendChoice, FriendSaid, FriendWord } from "./friendBond";
import type { FriendsBook, FriendsView } from "./friendsBook";

export type FriendMove = "ask" | "accept" | "refuse" | "retry";

export interface FriendLink {
  readonly choice: FriendChoice;
  readonly moving: FriendMove | null;
  readonly leads: boolean;
  readonly move: (move: FriendMove) => void;
  readonly end: () => Promise<boolean>;
}

const WAITING: FriendsView = { status: "waiting" };
const never = () => () => undefined;
const waiting = (): FriendsView => WAITING;

async function made(book: FriendsBook, slot: number, move: FriendMove): Promise<FriendWord | null> {
  if (move === "ask") return book.ask(slot);
  if (move !== "retry") return book.answer(slot, move === "accept");
  await book.open();
  return null;
}

const said = (word: FriendWord | null, over: FriendBond["kind"]): FriendSaid | null => {
  if (word === null || word === "sent") return null;
  return { word: word === "locked" ? "failed" : word, over };
};

export function useFriendBond(asks: {
  readonly state: PlayerState;
  readonly slot: number;
  readonly book: FriendsBook | null;
  readonly onSeen: ((slot: number) => void) | undefined;
}): FriendLink | null {
  const { state, slot, book, onSeen } = asks;
  const view = useSyncExternalStore(
    book?.subscribe ?? never,
    book?.read ?? waiting,
    book?.read ?? waiting,
  );
  const [word, setWord] = useState<FriendSaid | null>(null);
  const [moving, setMoving] = useState<FriendMove | null>(null);
  const [led, setLed] = useState(false);
  const isOpen = canBeFriend(state, slot);
  const bond = isOpen ? friendBond(state, slot, view) : null;
  const received = bond?.kind === "received";
  useEffect(() => {
    if (isOpen) void book?.open();
  }, [isOpen, book]);
  useEffect(() => {
    if (received) onSeen?.(slot);
  }, [received, slot, onSeen]);
  if (book === null || bond === null) return null;
  return {
    choice: friendChoice(bond, word),
    moving,
    leads: received || led,
    move(move) {
      if (moving !== null) return;
      setMoving(move);
      setWord(null);
      setLed(received);
      void made(book, slot, move).then((answer) => {
        setMoving(null);
        setWord(said(answer, bond.kind));
      });
    },
    end: () => (bond.kind === "friend" ? book.end(bond.id) : Promise.resolve(false)),
  };
}
