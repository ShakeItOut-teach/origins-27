import { nameShape, tidyName } from "@o27/core/player-name";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { noteGesture } from "./gestures";
import { sharedNameBook } from "./naming";
import type { AskName, NameBook, NameRefusal, NameSent, NameStore, NameView } from "./naming";
import type { GameStore } from "./store";

interface Writing {
  readonly from: string;
  readonly typed: string;
  readonly refusal: NameRefusal | null;
}

export interface Naming {
  readonly view: NameView;
  readonly sent: NameSent | null;
  readonly writing: Writing | null;
  readonly isSending: boolean;
  readonly isChanged: boolean;
  readonly isQuiet: boolean;
  readonly takeFocus: () => boolean;
  readonly write: (from: string) => void;
  readonly type: (typed: string) => void;
  readonly send: () => void;
  readonly leave: () => void;
  readonly retry: () => void;
  readonly hush: () => void;
}

type NamingStore = NameStore & Pick<GameStore, "subscribe">;

const NOTHING: NameView = { status: "none" };
const never = () => () => undefined;
const nothing = (): NameView => NOTHING;
const unsent = () => null;

function useNameBook(ask: AskName | null, store: NamingStore, isOpen: boolean) {
  const book = ask === null ? null : sharedNameBook(ask, store);
  const view = useSyncExternalStore(
    book?.subscribe ?? never,
    book?.read ?? nothing,
    book?.read ?? nothing,
  );
  const sent = useSyncExternalStore(
    book?.subscribe ?? never,
    book?.sent ?? unsent,
    book?.sent ?? unsent,
  );
  const seedNow = (): number => store.getState().seed;
  const seed = useSyncExternalStore(store.subscribe, seedNow, seedNow);
  useEffect(() => {
    if (!isOpen || book === null) return;
    void book.visit();
    const again = (): void => {
      if (book.read().status === "failed") void book.look();
    };
    window.addEventListener("online", again);
    return () => {
      window.removeEventListener("online", again);
    };
  }, [isOpen, book, seed]);
  return { book, view, sent, seed };
}

function useWriting(book: NameBook | null, seed: number, isHidden: boolean) {
  const [writing, setWriting] = useState<Writing | null>(null);
  const [isChanged, setChanged] = useState(false);
  const [isQuiet, setQuiet] = useState(false);
  const wantsFocus = useRef(false);
  const isAway = useRef(false);
  const wasShown = useRef(false);
  useEffect(() => {
    isAway.current = isHidden || writing === null;
  }, [isHidden, writing]);
  useEffect(() => {
    wantsFocus.current = !isAway.current;
    setWriting(null);
    setChanged(false);
    setQuiet(false);
  }, [seed]);
  useEffect(() => {
    if (!isHidden) {
      wasShown.current = true;
      return;
    }
    if (!wasShown.current) return;
    wasShown.current = false;
    setChanged(false);
    book?.forget();
  }, [isHidden, book]);
  const flags = { isChanged, setChanged, isQuiet, setQuiet };
  return { writing, setWriting, ...flags, wantsFocus, isAway };
}

export function useNaming(asks: {
  readonly ask: AskName | null;
  readonly store: NamingStore;
  readonly isOpen: boolean;
  readonly isHidden: boolean;
}): Naming | null {
  const { ask, store, isOpen, isHidden } = asks;
  const { book, view, sent, seed } = useNameBook(ask, store, isOpen);
  const written = useWriting(book, seed, isHidden);
  const { writing, setWriting, isChanged, setChanged, isQuiet, setQuiet } = written;
  const { wantsFocus, isAway } = written;
  const isSending = sent !== null && sent.refusal === null;
  if (!isOpen) return null;
  const refuse = (refusal: NameRefusal): void => {
    setWriting((was) => (was === null ? null : { ...was, refusal }));
  };
  const leave = (): void => {
    wantsFocus.current = true;
    setWriting(null);
    book?.forget();
  };
  return {
    ...{ view, sent, writing, isSending, isChanged, isQuiet, leave },
    takeFocus() {
      const wanted = wantsFocus.current;
      wantsFocus.current = false;
      return wanted;
    },
    write(from) {
      noteGesture("nameEdit");
      book?.forget();
      setChanged(false);
      setWriting({ from, typed: from, refusal: null });
    },
    type(typed) {
      setWriting((was) => (was === null ? null : { ...was, typed, refusal: null }));
    },
    send() {
      if (book === null || writing === null || isSending) return;
      if (writing.from !== "" && tidyName(writing.typed) === writing.from) {
        leave();
        return;
      }
      const { problem } = nameShape(writing.typed);
      if (problem !== null) {
        refuse(problem);
        return;
      }
      setWriting({ ...writing, refusal: null });
      void book.choose(writing.typed).then((refusal) => {
        if (refusal === undefined) return;
        if (refusal !== null) {
          refuse(refusal);
          return;
        }
        setChanged(true);
        setQuiet(false);
        wantsFocus.current = !isAway.current;
        setWriting(null);
      });
    },
    retry() {
      setQuiet(false);
      void book?.look();
    },
    hush() {
      setQuiet(true);
      book?.forget();
    },
  };
}
