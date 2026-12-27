import type { PassageTextKey } from "@o27/data";
import { pillButton, plainButton } from "../game/buttonKind";
import { passageText } from "../game/passageText";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { PassageGame } from "./PassageChoice";
import "./InstallEntry.css";
import "./Passage.css";

type Act = "how" | "type" | "find" | "open" | "delete";

const ACTS: Readonly<Record<Act, PassageTextKey>> = {
  how: "passage.entry.how",
  type: "passage.entry.type",
  find: "passage.find",
  open: "passage.aside.open",
  delete: "passage.aside.delete",
};

const ENTRIES = {
  browser: {
    title: "passage.entry.title",
    text: "passage.entry.text",
    acts: ["how", "type"],
  },
  app: { title: "passage.here.title", text: "passage.here.text", acts: ["find", "type"] },
  aside: { title: "passage.aside.title", text: null, acts: ["open", "delete"] },
} as const satisfies Readonly<
  Record<string, { title: PassageTextKey; text: PassageTextKey | null; acts: readonly [Act, Act] }>
>;

export function PassageEntry(props: {
  readonly lang: Lang;
  readonly kind: keyof typeof ENTRIES;
  readonly aside?: PassageGame;
  readonly onAct: (act: Act) => void;
}) {
  const { lang, kind, aside, onAct } = props;
  const { title, text, acts } = ENTRIES[kind];
  const [first, second] = acts;
  return (
    <div className="install-entry" data-testid={`passage-entry-${kind}`}>
      <strong>{passageText(lang, title)}</strong>
      {text !== null && <span>{passageText(lang, text)}</span>}
      {aside !== undefined && (
        <span>
          {passageText(lang, "passage.choice.facts", {
            nucleus: translate(lang, "organelle.nucleus.name"),
            level: aside.level,
            date: aside.date,
          })}
        </span>
      )}
      <div className="passage-pair">
        <button
          type="button"
          {...pillButton("quiet", "small")}
          onClick={() => {
            onAct(first);
          }}
        >
          {passageText(lang, ACTS[first])}
        </button>
        <button
          type="button"
          {...plainButton("link")}
          onClick={() => {
            onAct(second);
          }}
        >
          {passageText(lang, ACTS[second])}
        </button>
      </div>
    </div>
  );
}
