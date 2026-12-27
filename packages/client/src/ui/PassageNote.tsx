import type { PassageTextKey } from "@o27/data";
import { pillButton, plainButton } from "../game/buttonKind";
import { passageText } from "../game/passageText";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { PassageFrame } from "./PassageFrame";

export type PassageNoteKind =
  | "ask"
  | "invite"
  | "inviteSafari"
  | "ready"
  | "gone"
  | "arriving"
  | "expired"
  | "done"
  | "doneAside"
  | "failed";

type Action = PassageTextKey | "action.continue" | "action.retry";
type Look = "main" | "quiet" | "link";

interface Note {
  readonly title: PassageTextKey;
  readonly texts: readonly PassageTextKey[];
  readonly acts: readonly (readonly [Action, Look])[];
}

const NOTES: Readonly<Record<PassageNoteKind, Note>> = {
  ask: {
    title: "passage.ask.title",
    texts: ["passage.ask.text"],
    acts: [
      ["passage.find", "main"],
      ["passage.ask.new", "quiet"],
    ],
  },
  invite: {
    title: "passage.invite.title",
    texts: ["passage.invite.text"],
    acts: [
      ["passage.entry.how", "main"],
      ["passage.invite.later", "link"],
    ],
  },
  inviteSafari: {
    title: "passage.invite.title",
    texts: ["passage.invite.text", "passage.invite.safari"],
    acts: [
      ["passage.entry.how", "main"],
      ["passage.invite.later", "link"],
    ],
  },
  ready: {
    title: "passage.ready.title",
    texts: ["passage.ready.text"],
    acts: [["passage.ready.cancel", "quiet"]],
  },
  gone: {
    title: "passage.gone.title",
    texts: ["passage.gone.text"],
    acts: [
      ["passage.gone.back", "quiet"],
      ["passage.gone.new", "link"],
    ],
  },
  arriving: { title: "passage.arriving.title", texts: ["passage.arriving.text"], acts: [] },
  expired: {
    title: "passage.expired.title",
    texts: ["passage.expired.text"],
    acts: [["passage.expired.again", "main"]],
  },
  done: {
    title: "passage.done.title",
    texts: ["passage.done.text", "passage.done.notify"],
    acts: [["action.continue", "main"]],
  },
  doneAside: {
    title: "passage.done.title",
    texts: ["passage.done.text", "passage.done.aside", "passage.done.notify"],
    acts: [["action.continue", "main"]],
  },
  failed: {
    title: "passage.failed.title",
    texts: ["passage.failed.text"],
    acts: [["action.retry", "main"]],
  },
};

const MINUTES_LEFT = 14;

function nameOf(lang: Lang, act: Action): string {
  return act === "action.continue" || act === "action.retry"
    ? translate(lang, act)
    : passageText(lang, act);
}

export function PassageNote(props: {
  readonly lang: Lang;
  readonly kind: PassageNoteKind;
  readonly onClose: (() => void) | null;
  readonly onAct: (act: Action) => void;
}) {
  const { lang, kind, onClose, onAct } = props;
  const note = NOTES[kind];
  return (
    <PassageFrame
      {...{ lang, onClose }}
      title={passageText(lang, note.title)}
      testId={`passage-${kind}`}
    >
      {note.texts.map((key, at) => (
        <p key={key} className={at === 0 ? "passage-text" : "passage-soft"} role="status">
          {passageText(lang, key, { n: MINUTES_LEFT })}
        </p>
      ))}
      <div className="passage-acts">
        {note.acts.map(([act, look]) => (
          <button
            key={act}
            type="button"
            {...(look === "link" ? plainButton("link") : pillButton(look))}
            onClick={() => {
              onAct(act);
            }}
          >
            {nameOf(lang, act)}
          </button>
        ))}
      </div>
    </PassageFrame>
  );
}
