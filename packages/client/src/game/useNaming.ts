import { tidyName } from "@o27/core";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { noteGesture } from "./gestures";
import { sharedNameBook, typedProblem } from "./naming";
import type { AskName, NameRefusal, NameStore, NameView } from "./naming";

interface Writing {
  readonly from: string;
  readonly typed: string;
  readonly refusal: NameRefusal | null;
}

export interface Naming {
  readonly view: NameView;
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

const NOTHING: NameView = { status: "waiting" };
const never = () => () => undefined;
const nothing = (): NameView => NOTHING;

function useNameBook(ask: AskName | null, store: NameStore, isOpen: boolean) {
  const book = ask === null ? null : sharedNameBook(ask, store);
  const view = useSyncExternalStore(
    book?.subscribe ?? never,
    book?.read ?? nothing,
    book?.read ?? nothing,
  );
  useEffect(() => {
    if (!isOpen || book === null) return;
    void book.look();
    const again = (): void => {
      if (book.read().status === "failed") void book.look();
    };
    window.addEventListener("online", again);
    return () => {
      window.removeEventListener("online", again);
    };
  }, [isOpen, book]);
  return { book, view };
}

export function useNaming(asks: {
  readonly ask: AskName | null;
  readonly store: NameStore;
  readonly isOpen: boolean;
  readonly isHidden: boolean;
}): Naming | null {
  const { ask, store, isOpen, isHidden } = asks;
  const { book, view } = useNameBook(ask, store, isOpen);
  const [writing, setWriting] = useState<Writing | null>(null);
  const [isSending, setSending] = useState(false);
  const [isChanged, setChanged] = useState(false);
  const [isQuiet, setQuiet] = useState(false);
  const wantsFocus = useRef(false);
  useEffect(() => {
    if (isHidden) setChanged(false);
  }, [isHidden]);
  if (!isOpen) return null;
  const refuse = (refusal: NameRefusal): void => {
    setWriting((was) => (was === null ? null : { ...was, refusal }));
  };
  const leave = (): void => {
    wantsFocus.current = true;
    setWriting(null);
  };
  return {
    ...{ view, writing, isSending, isChanged, isQuiet, leave },
    takeFocus() {
      const wanted = wantsFocus.current;
      wantsFocus.current = false;
      return wanted;
    },
    write(from) {
      noteGesture("nameEdit");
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
      const problem = writing.typed.trim() === "" ? "short" : typedProblem(writing.typed);
      if (problem !== null) {
        refuse(problem);
        return;
      }
      setSending(true);
      void book.choose(writing.typed).then((refusal) => {
        setSending(false);
        if (refusal !== null) {
          refuse(refusal);
          return;
        }
        setChanged(true);
        setQuiet(false);
        leave();
      });
    },
    retry() {
      void book?.look();
    },
    hush() {
      setQuiet(true);
    },
  };
}
