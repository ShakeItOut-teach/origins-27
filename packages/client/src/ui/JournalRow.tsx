import { rivalName } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { foeOf } from "../game/journal";
import { reportAgo, reportGains, reportHead, turnbackFact } from "../game/reportFacts";
import { hasBattle } from "../game/reportText";
import type { BattleReport } from "../game/reportText";
import { spyFacts } from "../game/spyText";
import { storyFoe } from "../game/story";
import { translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { GoMark } from "./GoMark";
import { SideMark } from "./SideMark";
import { StoryFoeFace } from "./StoryFoeFace";
import "./WaitBadge.css";

export interface RowActions {
  /** Ouvre le récit d'un combat (ADR 0144). */
  readonly onRead: (report: BattleReport) => void;
  /** Ne garder que les rapports avec ce rival (QV-05). */
  readonly onFoe?: (foe: string) => void;
}

interface Props extends RowActions {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly report: Report;
  /** Arrivé depuis la dernière visite des Récits : le point « nouveau ». */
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

/**
 * Un rapport, sur une ligne (ADR 0144), en icônes et en chiffres (ADR 0146, G-60) : le portrait
 * d'en face marqué de la forme de son camp (G-57), la sorte du rapport et son issue, le nom, quand,
 * ce qu'on y a gagné ou perdu. Un combat se touche : son récit s'ouvre, avec ce qu'on peut faire
 * ensuite. Un rapport sans combat dit tout sur sa ligne ; un espionnage, ce que la sonde a vu.
 */
export function JournalRow({ state, lang, report, fresh = false, onRead, onFoe }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const text = (
    <span className="story-row-text">
      <FactView className="story-row-title" fact={reportHead(lang, state, report)} />
      <FactView className="story-row-time" fact={reportAgo(lang, state, report.at)} />
      <ReportGains report={report} lang={lang} />
    </span>
  );
  const mark = fresh && (
    <span className="wait-badge is-alert" data-testid="journal-new">
      <span className="voice-only">{t("story.unread")}</span>
    </span>
  );
  const rowClass = `story-row is-${report.kind} ${report.won ? "is-won" : "is-lost"}`;
  if (hasBattle(report)) {
    const foe = storyFoe(state, report, report.battle);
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
          <span className={`story-row-face is-${foe.camp}`} aria-hidden="true">
            <StoryFoeFace foe={foe} />
            <SideMark camp={foe.camp} />
          </span>
          {text}
          {mark}
          <GoMark />
          <span className="voice-only">{t("story.read")}</span>
        </button>
      </li>
    );
  }
  const why = turnbackFact(lang, report);
  const rival = foeOf(report);
  return (
    <li className={rowClass} data-testid="journal-row" data-kind={report.kind}>
      <div className="story-row-still">
        {text}
        {mark}
      </div>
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
