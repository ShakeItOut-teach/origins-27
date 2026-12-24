import { rivalName } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { foeOf } from "../game/journal";
import { reportAgo, reportGains, reportHead, turnbackFact } from "../game/reportFacts";
import { isFight } from "../game/reportText";
import { spyFacts } from "../game/spyText";
import { battleFoe, foeRelation } from "../game/battleFoe";
import { translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { FoeFace } from "./FoeFace";
import { GoMark } from "./GoMark";
import { RelationMark } from "./RelationMark";

export interface RowActions {
  readonly onRead: (report: Report) => void;
  /** Ne garder que les rapports avec ce rival (QV-05). */
  readonly onFoe?: (foe: string) => void;
}

interface Props extends RowActions {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly report: Report;
  readonly fresh?: boolean;
}

/** Ce qui a été gagné ou pris, les cellules filles perdues : en icônes et en chiffres (G-60). */
export function ReportGains({ report, lang }: { readonly report: Report; readonly lang: Lang }) {
  const facts = reportGains(lang, report);
  if (facts.length === 0) return null;
  return (
    <span className="story-row-gains">
      {facts.map((fact) => (
        <FactView key={fact.label} fact={fact} />
      ))}
    </span>
  );
}

export function NewMark({ lang }: { readonly lang: Lang }) {
  return (
    <span className="wait-badge is-alert" data-testid="journal-new">
      <span className="voice-only">{translate(lang, "story.unread")}</span>
    </span>
  );
}

export function JournalRow({ state, lang, report, fresh = false, onRead, onFoe }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const foe = isFight(report) ? battleFoe(state, report) : null;
  const text = (
    <span className="story-row-text">
      <span className="story-row-head">
        <RelationMark relation={foe === null ? null : foeRelation(foe)} lang={lang} />
        <FactView className="story-row-title" fact={reportHead(lang, state, report)} />
      </span>
      <FactView className="story-row-time" fact={reportAgo(lang, state, report.at)} />
      <ReportGains report={report} lang={lang} />
    </span>
  );
  const rowClass = `story-row is-${report.kind} ${report.won ? "is-won" : "is-lost"}`;
  if (foe !== null) {
    return (
      <li className={rowClass} data-testid="journal-row" data-kind={report.kind}>
        <button
          type="button"
          className="story-row-open"
          data-testid="journal-battle"
          onClick={() => {
            onRead(report);
          }}
        >
          <FoeFace foe={foe} />
          {text}
          {fresh && <NewMark lang={lang} />}
          <GoMark />
          <span className="voice-only">{t("battle.open")}</span>
        </button>
      </li>
    );
  }
  const why = turnbackFact(lang, report);
  const rival = foeOf(report);
  return (
    <li className={rowClass} data-testid="journal-row" data-kind={report.kind}>
      <div className="story-row-still">{text}</div>
      {why !== null && <FactView className="story-row-note" fact={why} testId="journal-turnback" />}
      {spyFacts(lang, report).map((fact) => (
        <FactView key={fact.label} className="story-row-note" fact={fact} testId="journal-spy" />
      ))}
      {rival !== null && onFoe !== undefined && (
        <button
          type="button"
          className="link-button"
          data-testid="journal-foe"
          onClick={() => {
            onFoe(rival);
          }}
        >
          {fillText(t("reports.foeOnly"), {
            name: rivalName(state, rival) || t("reports.someone"),
          })}
        </button>
      )}
    </li>
  );
}
