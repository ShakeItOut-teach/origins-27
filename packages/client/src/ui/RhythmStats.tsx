import { useEffect, useRef, useState } from "react";
import { friendsText } from "../game/friendsText";
import { guardScreenText } from "../game/guardText";
import { readRhythms, rhythmLists, rhythmSummary } from "../game/rhythm-stats";
import type { AskRhythms, RhythmList, RhythmView } from "../game/rhythm-stats";
import { percentText } from "../game/stats-text";
import type { Lang } from "../game/text";
import "../theme/buttons.css";

interface Props {
  readonly ask: AskRhythms;
  readonly lang: Lang;
}

function Ranges({
  list: { id, rows },
  whole,
  lang,
}: {
  readonly list: RhythmList;
  readonly whole: number;
  readonly lang: Lang;
}) {
  return (
    <section data-testid={`rhythm-${id}`}>
      <h4 className="sheet-title">{guardScreenText(lang, `rhythm.${id}`)}</h4>
      <p className="sheet-note">{guardScreenText(lang, `rhythm.${id}.text`)}</p>
      <ul className="stat-list">
        {rows.map(({ name, count }) => (
          <li key={name}>
            <span>{name}</span>
            <strong>{count}</strong>
            <small>{percentText(count, whole, lang)}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Failed({
  lang,
  isAsking,
  onRetry,
}: {
  readonly lang: Lang;
  readonly isAsking: boolean;
  readonly onRetry: () => void;
}) {
  return (
    <>
      <p className="account-error" role="alert" data-testid="rhythm-failed">
        {guardScreenText(lang, "names.failed")}
      </p>
      <button
        type="button"
        className="button button-small button-quiet"
        aria-disabled={isAsking}
        data-testid="rhythm-retry"
        onClick={onRetry}
      >
        {isAsking ? friendsText(lang, "friends.retry.wait") : guardScreenText(lang, "action.retry")}
      </button>
    </>
  );
}

export function RhythmStats({ ask, lang }: Props) {
  const [view, setView] = useState<RhythmView | null>(null);
  const [isAsking, setAsking] = useState(false);
  const alive = useRef(true);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    alive.current = true;
    void readRhythms(ask).then((found) => {
      if (alive.current) setView(found);
    });
    return () => {
      alive.current = false;
    };
  }, [ask]);
  const retry = (): void => {
    if (isAsking) return;
    setAsking(true);
    void readRhythms(ask).then((found) => {
      if (!alive.current) return;
      setAsking(false);
      setView(found);
      if (found !== "failed") root.current?.focus();
    });
  };
  return (
    <section data-testid="stats-rhythm" ref={root} tabIndex={-1}>
      <h3 className="sheet-title">{guardScreenText(lang, "rhythm.title")}</h3>
      <p className="sheet-note">{guardScreenText(lang, "rhythm.text")}</p>
      {view === null && <p role="status">{guardScreenText(lang, "rhythm.wait")}</p>}
      {view === "failed" && <Failed {...{ lang, isAsking }} onRetry={retry} />}
      {view !== null && view !== "failed" && (
        <>
          <p data-testid="rhythm-summary">{rhythmSummary(view, lang)}</p>
          {"comptes" in view &&
            view.comptes > 0 &&
            rhythmLists(view, lang).map((list) => (
              <Ranges key={list.id} {...{ list, lang }} whole={view.comptes} />
            ))}
        </>
      )}
    </section>
  );
}
