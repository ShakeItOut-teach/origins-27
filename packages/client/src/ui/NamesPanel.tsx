import type { NameJudgeRequest, ReportedName } from "@o27/data/name-reports";
import { useEffect, useRef, useState } from "react";
import { cheatDate } from "../game/cheat-text";
import { guardScreenText } from "../game/guardText";
import type { GuardKey } from "../game/guardText";
import { decidedBefore, nameNowLine, reportsLine } from "../game/names-text";
import { friendsText } from "../game/friendsText";
import type { NameOutcome, NamesView } from "../game/reportedNames";
import { fillText } from "../game/text";
import type { Lang } from "../game/text";
import { useBackKey } from "../game/useBackKey";
import { Voice } from "./Voice";
import "../theme/buttons.css";
import "./NamesPanel.css";

interface Props {
  readonly view: NonNullable<NamesView>;
  readonly lang: Lang;
  readonly onDecide: (request: NameJudgeRequest) => Promise<NameOutcome>;
  readonly onRetry: () => Promise<boolean>;
}

interface ChoiceProps {
  readonly name: string;
  readonly lang: Lang;
  readonly isBusy: boolean;
  readonly isSending: boolean;
  readonly onKeep: () => void;
  readonly onWithdraw: () => void;
}

type Decision = "keep" | "withdraw";

export function NameChoice({ name, lang, isBusy, isSending, onKeep, onWithdraw }: ChoiceProps) {
  const [step, setStep] = useState<{ what: Decision; isAsking: boolean } | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const question = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (step !== null) (step.isAsking ? question : opener).current?.focus({ preventScroll: true });
  }, [step]);
  const button = (key: GuardKey, testId: string, onClick: () => void, kind = "button-quiet") => (
    <button
      ref={key === `names.${step?.what ?? ""}` ? opener : undefined}
      type="button"
      className={`button button-small ${kind}`}
      disabled={isBusy && !(isSending && testId === "names-confirm")}
      aria-disabled={isBusy}
      data-testid={testId}
      onClick={onClick}
    >
      {guardScreenText(lang, key)}
    </button>
  );
  const ask = (what: Decision, isAsking: boolean) => (): void => {
    setStep({ what, isAsking });
  };
  useBackKey(
    () => {
      if (step !== null && !isBusy) setStep({ ...step, isAsking: false });
    },
    Number(step?.isAsking === true),
  );
  if (step?.isAsking !== true)
    return (
      <div className="names-actions">
        {button("names.keep", "names-keep", ask("keep", true))}
        {button("names.withdraw", "names-withdraw", ask("withdraw", true))}
      </div>
    );
  const { what } = step;
  return (
    <>
      <p className="names-question" ref={question} tabIndex={-1} data-testid="names-question">
        {fillText(guardScreenText(lang, `names.${what}.ask`), { name })}
      </p>
      <div className="names-actions">
        {what === "keep"
          ? button(isSending ? "names.keep.wait" : "names.keep.confirm", "names-confirm", onKeep)
          : button(
              isSending ? "names.withdraw.wait" : "names.withdraw.confirm",
              "names-confirm",
              onWithdraw,
              "button-danger",
            )}
        {button("names.back", "names-back", ask(what, false))}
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

export function Unread({
  lang,
  onRetry,
}: {
  readonly lang: Lang;
  readonly onRetry: () => Promise<void>;
}) {
  const [isAsking, setAsking] = useState(false);
  const text = guardScreenText(lang, "names.failed");
  const retry = (): void => {
    if (isAsking) return;
    setAsking(true);
    void onRetry().then(() => {
      setAsking(false);
    });
  };
  return (
    <>
      <p className="account-error" data-testid="names-unread">
        {text}
      </p>
      <Voice>{!isAsking && text}</Voice>
      <div className="names-actions">
        <button
          type="button"
          className="button button-small button-quiet"
          aria-disabled={isAsking}
          data-testid="names-retry"
          onClick={retry}
        >
          {isAsking
            ? friendsText(lang, "friends.retry.wait")
            : guardScreenText(lang, "action.retry")}
        </button>
      </div>
    </>
  );
}

export function NamesPanel({ view, lang, onDecide, onRetry }: Props) {
  const [busy, setBusy] = useState<number | null>(null);
  const [failed, setFailed] = useState<{ id: number; key: GuardKey } | null>(null);
  const [told, setTold] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const decide = (one: ReportedName, request: NameJudgeRequest) => (): void => {
    if (busy !== null) return;
    setBusy(one.id);
    setFailed(null);
    setTold(null);
    void onDecide(request).then((outcome) => {
      setBusy(null);
      setTold(decidedBefore(outcome, one.name, lang));
      if (outcome === "failed") setFailed({ id: one.id, key: "names.failed" });
      else if (outcome === "tooMany") setFailed({ id: one.id, key: "account.tooMany" });
      else root.current?.focus();
    });
  };
  const names = view === "failed" ? null : view.names;
  const retry = async (): Promise<void> => {
    if (await onRetry()) root.current?.focus();
  };
  return (
    <div className="names-panel" data-testid="names" ref={root} tabIndex={-1}>
      <p className="names-told" role="status" data-testid="names-told">
        {told}
      </p>
      {names === null && <Unread {...{ lang }} onRetry={retry} />}
      {names?.length === 0 && (
        <p data-testid="names-empty">{guardScreenText(lang, "names.empty")}</p>
      )}
      {names?.map((one) => (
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
              {...{ lang, name: one.name, isBusy: busy !== null, isSending: busy === one.id }}
              onKeep={decide(one, { garder: one.id })}
              onWithdraw={decide(one, { retirer: one.id })}
            />
          )}
          {failed?.id === one.id && (
            <p className="account-error" role="alert" data-testid="names-failed">
              {guardScreenText(lang, failed.key)}
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
