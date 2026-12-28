import type { PassageTextKey } from "@o27/data";
import type { ReactNode } from "react";
import { pillButton } from "../game/buttonKind";
import { passageEntryText } from "../game/passageEntryText";
import { passageText } from "../game/passageText";
import type { PassageSide, PassageWords } from "../game/passageText";
import { translate } from "../game/text";
import { PassageFrame } from "./PassageFrame";

export type PassageNoteKind =
  | "ask"
  | "ready"
  | "lost"
  | "gone"
  | "loading"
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

interface Note {
  readonly title: PassageTextKey;
  readonly texts: (side: PassageSide) => readonly PassageTextKey[];
  readonly acts: readonly (readonly [PassageAct, Look])[];
}

const plain = (
  kind: "failed" | "full" | "refused" | "expired" | "ask",
): Pick<Note, "title" | "texts"> => ({
  title: `passage.${kind}.title`,
  texts: () => [`passage.${kind}.text`],
});

const NOTES: Readonly<Record<Exclude<PassageNoteKind, "loading">, Note>> = {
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
  failed: { ...plain("failed"), acts: [["retry", "main"]] },
  full: { ...plain("full"), acts: [["retry", "main"]] },
};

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

export function PassageNote(props: {
  readonly words: PassageWords;
  readonly kind: PassageNoteKind;
  readonly minutes?: number;
  readonly busy?: boolean;
  readonly onClose: (() => void) | null;
  readonly onAct: (act: PassageAct) => void;
  readonly children?: ReactNode;
}) {
  const { words, kind, minutes = 0, busy = false, onClose, onAct, children } = props;
  if (kind === "loading")
    return (
      <main className="passage-page" aria-busy="true" data-testid="passage-loading">
        <p className="passage-soft" role="status">
          {passageText(words, "passage.waiting")}
        </p>
      </main>
    );
  const { title, texts, acts } = NOTES[kind];
  return (
    <PassageFrame
      {...{ words, busy, onClose }}
      title={passageText(words, title)}
      testId={`passage-${kind}`}
    >
      {texts(words.side).map((key, at) => (
        <p key={key} className={at === 0 ? "passage-text" : "passage-soft"} role="status">
          {passageText(words, key, { n: minutes })}
        </p>
      ))}
      <div className="passage-acts">
        {acts.map(([act, look]) => (
          <button
            key={act}
            type="button"
            {...pillButton(look)}
            disabled={busy}
            data-testid={`passage-${act}`}
            onClick={() => {
              onAct(act);
            }}
          >
            {nameOf(words, kind, act)}
          </button>
        ))}
      </div>
      {children}
    </PassageFrame>
  );
}
