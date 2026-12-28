import type { PassageTextKey } from "@o27/data";
import type { ReactNode } from "react";
import { pillButton } from "../game/buttonKind";
import { passageEntryText } from "../game/passageEntryText";
import type { PassageMove } from "../game/passageDesk";
import { passageText } from "../game/passageText";
import type { PassageSide, PassageWords } from "../game/passageText";
import { translate } from "../game/text";
import { PassageFrame } from "./PassageFrame";

export type PassageNoteKind =
  | "ask"
  | "ready"
  | "lost"
  | "gone"
  | "expired"
  | "done"
  | "stayed"
  | "notify"
  | "refused"
  | "kept"
  | "shut"
  | "failed"
  | "full";

export type PassageAct = "find" | "play" | "cancel" | "back" | "again" | "retry";
type Look = "main" | "quiet";

type NoteKey = PassageTextKey | "late.title" | "late.text";

interface Note {
  readonly title: NoteKey;
  readonly texts: (side: PassageSide) => readonly NoteKey[];
  readonly acts: readonly (readonly [PassageAct, Look])[];
}

const plain = (kind: "full" | "refused" | "expired" | "ask"): Pick<Note, "title" | "texts"> => ({
  title: `passage.${kind}.title`,
  texts: () => [`passage.${kind}.text`],
});

const NOTES: Readonly<Record<PassageNoteKind, Note>> = {
  ask: {
    ...plain("ask"),
    acts: [
      ["find", "main"],
      ["play", "quiet"],
    ],
  },
  ready: {
    title: "passage.ready.title",
    texts: () => ["passage.ready.text", "passage.ready.left"],
    acts: [["cancel", "quiet"]],
  },
  lost: {
    title: "passage.ready.title",
    texts: () => ["passage.ready.text", "passage.lost"],
    acts: [["cancel", "quiet"]],
  },
  gone: {
    title: "passage.gone.title",
    texts: (side) => [side === "app" ? "passage.gone.browser" : "passage.gone.app"],
    acts: [["back", "quiet"]],
  },
  expired: { ...plain("expired"), acts: [["again", "main"]] },
  done: {
    title: "passage.done.title",
    texts: () => ["passage.done.text"],
    acts: [["play", "main"]],
  },
  notify: {
    title: "passage.done.title",
    texts: () => ["passage.done.text", "passage.done.notify"],
    acts: [["play", "main"]],
  },
  stayed: {
    title: "passage.done.title",
    texts: () => ["passage.done.stayed"],
    acts: [["play", "main"]],
  },
  refused: { ...plain("refused"), acts: [["play", "main"]] },
  kept: {
    title: "passage.refused.title",
    texts: () => ["passage.refused.kept", "passage.refused.way"],
    acts: [["play", "main"]],
  },
  shut: {
    title: "passage.refused.title",
    texts: () => ["passage.refused.kept"],
    acts: [["play", "main"]],
  },
  failed: { title: "late.title", texts: () => ["late.text"], acts: [["retry", "main"]] },
  full: { ...plain("full"), acts: [["retry", "main"]] },
};

const MOVES: Readonly<Record<PassageAct, PassageMove | "play">> = {
  ...{ find: "ask", back: "ask", again: "ask" },
  ...{ cancel: "cancel", retry: "retry", play: "play" },
};

const WAITING = {
  cancel: "passage.ready.cancel.wait",
  back: "passage.gone.back.wait",
  again: "passage.expired.again.wait",
  retry: "passage.retry.wait",
} as const;

function waitOf(words: PassageWords, act: Exclude<PassageAct, "play">): string {
  if (act === "find") return passageEntryText(words.lang, "passage.find.wait");
  return passageText(words, WAITING[act]);
}

function nameOf(words: PassageWords, kind: PassageNoteKind, act: PassageAct): string {
  const { lang } = words;
  if (act === "find") return passageEntryText(lang, "passage.find");
  if (act === "retry") return translate(lang, "action.retry");
  if (act === "cancel") return passageText(words, "passage.ready.cancel");
  if (act === "back") return passageText(words, "passage.gone.back");
  if (act === "again") return passageText(words, "passage.expired.again");
  return kind === "ask"
    ? passageText(words, "passage.ask.new")
    : translate(lang, "action.continue");
}

const said = (words: PassageWords, key: NoteKey, minutes = 0): string =>
  key === "late.title" || key === "late.text"
    ? translate(words.lang, key)
    : passageText(words, key, { n: minutes });

export function PassageNote(props: {
  readonly words: PassageWords;
  readonly kind: PassageNoteKind;
  readonly minutes?: number;
  readonly waits: PassageMove | null;
  readonly onClose: (() => void) | null;
  readonly onAct: (act: PassageAct) => void;
  readonly children?: ReactNode;
}) {
  const { words, kind, minutes = 0, waits, onClose, onAct, children } = props;
  const { title, texts, acts } = NOTES[kind];
  return (
    <PassageFrame
      {...{ words, onClose, busy: waits !== null }}
      title={said(words, title)}
      testId={`passage-${kind}`}
    >
      {texts(words.side).map((key, at) => (
        <p key={key} className={at === 0 ? "passage-text" : "passage-soft"} role="status">
          {said(words, key, minutes)}
        </p>
      ))}
      <div className="passage-acts">
        {acts.map(([act, look]) => (
          <button
            key={act}
            type="button"
            {...pillButton(look)}
            disabled={waits !== null}
            data-testid={`passage-${act}`}
            onClick={() => {
              onAct(act);
            }}
          >
            {act !== "play" && waits === MOVES[act] ? waitOf(words, act) : nameOf(words, kind, act)}
          </button>
        ))}
      </div>
      {children}
    </PassageFrame>
  );
}
