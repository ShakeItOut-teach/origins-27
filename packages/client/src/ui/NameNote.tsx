import type { ReactNode } from "react";
import { nameText, nextChange, refusalText } from "../game/naming";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { Naming } from "../game/useNaming";

const Waiting = ({ lang }: { readonly lang: Lang }) => (
  <>
    <strong>{nameText(lang, "name.label")}</strong>
    <span>{nameText(lang, "name.waiting")}</span>
  </>
);

export function NameNote(props: {
  readonly lang: Lang;
  readonly naming: Naming | null;
  readonly now: number;
  readonly children: ReactNode;
}) {
  const { lang, naming, now, children } = props;
  if (naming === null) return children;
  const { view, sent, isChanged, isQuiet, retry } = naming;
  const left = nextChange(view, now);
  if (sent !== null) {
    if (sent.refusal === null) return <Waiting lang={lang} />;
    return (
      <>
        <strong>{sent.name}</strong>
        <span>{refusalText(lang, sent.refusal, left ?? 0)}</span>
      </>
    );
  }
  if (view.status === "failed") {
    return (
      <>
        <strong>{nameText(lang, "name.label")}</strong>
        <span>{nameText(lang, "name.unread")}</span>
        <button type="button" className="link-button" data-testid="name-retry" onClick={retry}>
          {translate(lang, "action.retry")}
        </button>
      </>
    );
  }
  if (isQuiet) return children;
  if (view.status === "waiting") return <Waiting lang={lang} />;
  if (!isChanged && view.status === "known" && view.isWithdrawn === true) {
    return (
      <>
        <strong>{nameText(lang, "name.withdrawn")}</strong>
        <span>{nameText(lang, "name.withdrawn.next")}</span>
      </>
    );
  }
  if (!isChanged && left === null) return children;
  return (
    <>
      <strong>{nameText(lang, isChanged ? "name.changed" : "name.label")}</strong>
      {left !== null && <span>{nameText(lang, "name.tooSoon", left)}</span>}
    </>
  );
}
