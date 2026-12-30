import { useEffect, useRef, useState } from "react";
import { guardScreenText } from "../game/guardText";
import { readRhythms, rhythmLists, rhythmSummary } from "../game/rhythm-stats";
import type { AskRhythms, RhythmList, RhythmView } from "../game/rhythm-stats";
import { percentText } from "../game/stats-text";
import type { Lang } from "../game/text";
import { Unread } from "./NamesPanel";
import { Voice } from "./Voice";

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

export function RhythmStats({ ask, lang }: Props) {
  const [view, setView] = useState<RhythmView | null>(null);
  const alive = useRef(true);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    alive.current = true;
    void readRhythms(ask).then((found) => {
      if (alive.current) setView(found);
    });
    return () => {
      alive.current = false;
    };
  }, [ask]);
  const retry = async (): Promise<void> => {
    const found = await readRhythms(ask);
    if (!alive.current) return;
    setView(found);
    if (found !== "failed") title.current?.focus();
  };
  const wait = guardScreenText(lang, "rhythm.wait");
  const summary = view === null || view === "failed" ? null : rhythmSummary(view, lang);
  return (
    <section data-testid="stats-rhythm">
      <h3 className="sheet-title" ref={title} tabIndex={-1}>
        {guardScreenText(lang, "rhythm.title")}
      </h3>
      <p className="sheet-note">{guardScreenText(lang, "rhythm.text")}</p>
      <Voice>{view === null ? wait : summary}</Voice>
      {view === null && <p>{wait}</p>}
      {view === "failed" && (
        <div className="names-panel">
          <Unread lang={lang} onRetry={retry} />
        </div>
      )}
      {view !== null && view !== "failed" && (
        <>
          <p data-testid="rhythm-summary">{summary}</p>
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
