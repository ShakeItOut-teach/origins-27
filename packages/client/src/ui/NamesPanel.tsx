import type { NameJudgeRequest, ReportedName, ReportedNames } from "@o27/data/name-reports";
import { useEffect, useRef, useState } from "react";
import { cheatDate } from "../game/cheat-text";
import { guardScreenText } from "../game/guardText";
import type { GuardKey } from "../game/guardText";
import { decidedBefore, nameNowLine, reportsLine } from "../game/names-text";
import type { NameOutcome } from "../game/reportedNames";
import { fillText } from "../game/text";
import type { Lang } from "../game/text";
import "../theme/buttons.css";
import "./NamesPanel.css";

interface Props {
  readonly view: ReportedNames;
  readonly lang: Lang;
  readonly onDecide: (request: NameJudgeRequest) => Promise<NameOutcome>;
}

interface ChoiceProps {
  readonly name: string;
  readonly lang: Lang;
  readonly isBusy: boolean;
  readonly onKeep: () => void;
  readonly onWithdraw: () => void;
}

export function NameChoice({ name, lang, isBusy, onKeep, onWithdraw }: ChoiceProps) {
  const [isAsking, setAsking] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const question = useRef<HTMLParagraphElement>(null);
  const hasMoved = useRef(false);
  useEffect(() => {
    if (hasMoved.current) (isAsking ? question : opener).current?.focus({ preventScroll: true });
  }, [isAsking]);
  const ask = (next: boolean) => (): void => {
    hasMoved.current = true;
    setAsking(next);
  };
  const button = (key: GuardKey, testId: string, onClick: () => void, className = "") => (
    <button
      ref={testId === "names-withdraw" ? opener : undefined}
      type="button"
      className={`button button-small${className}`}
      disabled={isBusy}
      data-testid={testId}
      onClick={onClick}
    >
      {guardScreenText(lang, key)}
    </button>
  );
  if (!isAsking)
    return (
      <div className="names-actions">
        {button("names.keep", "names-keep", onKeep, " button-quiet")}
        {button("names.withdraw", "names-withdraw", ask(true), " button-quiet")}
      </div>
    );
  return (
    <>
      <p className="names-question" ref={question} tabIndex={-1} data-testid="names-question">
        {fillText(guardScreenText(lang, "names.withdraw.ask"), { name })}
      </p>
      <div className="names-actions">
        {button("names.withdraw.confirm", "names-confirm", onWithdraw, " button-danger")}
        {button("names.withdraw.back", "names-back", ask(false), " button-quiet")}
      </div>
    </>
  );
}

function NameFacts({ one, lang }: { readonly one: ReportedName; readonly lang: Lang }) {
  const now = nameNowLine(one, lang);
  const former = one.former.join(", ");
  return (
    <div className="names-facts">
      <h3 className="names-name" id={`names-${String(one.id)}`}>
        {one.name}
      </h3>
      {one.species !== null && <p className="names-species">{one.species}</p>}
      <p>
        {reportsLine(one, lang)}{" "}
        {fillText(guardScreenText(lang, "names.since"), { t: cheatDate(one.since, lang) })}
      </p>
      {former !== "" && <p>{fillText(guardScreenText(lang, "names.former"), { names: former })}</p>}
      {now !== null && <p data-testid="names-now">{now}</p>}
    </div>
  );
}

export function NamesPanel({ view, lang, onDecide }: Props) {
  const [busy, setBusy] = useState<number | null>(null);
  const [failed, setFailed] = useState<number | null>(null);
  const [told, setTold] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const decide = (one: ReportedName, request: NameJudgeRequest) => (): void => {
    setBusy(one.id);
    setFailed(null);
    setTold(null);
    void onDecide(request).then((outcome) => {
      setBusy(null);
      setTold(decidedBefore(outcome, one.name, lang));
      if (outcome === "failed") setFailed(one.id);
      else root.current?.focus();
    });
  };
  return (
    <div className="names-panel" data-testid="names" ref={root} tabIndex={-1}>
      <p className="names-told" role="status" data-testid="names-told">
        {told}
      </p>
      {view.names.length === 0 && (
        <p data-testid="names-empty">{guardScreenText(lang, "names.empty")}</p>
      )}
      {view.names.map((one) => (
        <section
          key={one.id}
          className="names-one"
          aria-labelledby={`names-${String(one.id)}`}
          data-testid="names-one"
        >
          <NameFacts {...{ one, lang }} />
          {one.own ? (
            <p data-testid="names-own">{guardScreenText(lang, "names.own")}</p>
          ) : (
            <NameChoice
              {...{ lang, name: one.name, isBusy: busy !== null }}
              onKeep={decide(one, { garder: one.id })}
              onWithdraw={decide(one, { retirer: one.id })}
            />
          )}
          {failed === one.id && (
            <p className="account-error" role="alert" data-testid="names-failed">
              {guardScreenText(lang, "names.failed")}
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
