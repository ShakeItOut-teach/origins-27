import type { PlayerState, PortraitGap } from "@o27/core";
import { noteGesture } from "../game/gestures";
import { gapTold, portraitChoices } from "../game/portraitChoice";
import type { PortraitChoice, ToldGap } from "../game/portraitChoice";
import { countOf, fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import type { Rubric, Tab } from "../game/tabs";
import type { Naming } from "../game/useNaming";
import { LineIcon } from "./LineIcon";
import { NameNote } from "./NameNote";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly told: ToldGap | "lost" | null;
  readonly chosen: PortraitChoice | undefined;
  readonly naming?: Naming | null;
  readonly onGo: (tab: Tab, rubric: Rubric) => void;
}

function Progress({ gap, lang }: { readonly gap: PortraitGap; readonly lang: Lang }) {
  if (gap.kind !== "repelled") return null;
  return (
    <span className="portrait-progress">
      <LineIcon name="defense" size={20} />
      {countOf(lang, gap.done, gap.needed)}
    </span>
  );
}

function Lost({ lang }: { readonly lang: Lang }) {
  return <span>{translate(lang, "portrait.lost")}</span>;
}

function Missing({
  state,
  lang,
  aim,
  onGo,
}: Omit<Props, "told" | "chosen" | "naming"> & { aim: ToldGap }) {
  const choice = portraitChoices(state, aim.part).find(({ id }) => id === aim.id);
  if (choice === undefined) return null;
  const { gap } = choice;
  if (gap === null) return <strong>{translate(lang, choice.name)}</strong>;
  const { text, path, to } = gapTold(gap, aim.part);
  const n = gap.kind === "repelled" ? formatCount(gap.needed, lang) : "";
  return (
    <>
      <strong>{translate(lang, choice.name)}</strong>
      <Progress gap={gap} lang={lang} />
      <span>{fillText(translate(lang, text), { n })}</span>
      <button
        type="button"
        className="link-button"
        data-testid="portrait-path"
        onClick={() => {
          noteGesture("portraitPath");
          onGo(...to);
        }}
      >
        {translate(lang, path)}
      </button>
    </>
  );
}

export function PortraitNote({ state, lang, told, chosen, naming = null, onGo }: Props) {
  const name = chosen === undefined ? null : <strong>{translate(lang, chosen.name)}</strong>;
  return (
    <div className="portrait-note" role="status" data-testid="portrait-note">
      {told === "lost" && <Lost lang={lang} />}
      {told !== null && told !== "lost" && <Missing {...{ state, lang, onGo }} aim={told} />}
      {told === null && (
        <NameNote {...{ lang, naming }} now={state.now}>
          {name}
        </NameNote>
      )}
    </div>
  );
}
