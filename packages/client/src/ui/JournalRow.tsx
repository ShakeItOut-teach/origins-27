import { rivalName } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { foeOf } from "../game/journal";
import { storyFoe } from "../game/story";
import { lostCells, storyWhen } from "../game/storyText";
import { formatAmount, formatAway, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";
import { LineIcon } from "./LineIcon";
import { StoryFoeFace } from "./StoryFoeFace";
import { hasBattle, reportTitle, turnbackWhy } from "../game/reportText";
import { spyLines } from "../game/spyText";
import type { BattleReport } from "../game/reportText";

/** Ce rapport raconte-t-il une perte de réserves plutôt qu'un gain ? */
function isTaken(report: Report): boolean {
  return !report.won && (report.kind === "defense" || report.kind === "leviathan");
}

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

/** Ce qui a été gagné ou pris, et les cellules perdues. */
export function ReportGains({ report, lang }: { readonly report: Report; readonly lang: Lang }) {
  const t = (key: TextKey): string => translate(lang, key);
  const sign = isTaken(report) ? "−" : "+";
  return (
    <span className="story-row-gains">
      {(["sugar", "bricks", "proteins"] as const)
        .filter((id) => report[id] > 0)
        .map((id) => (
          <span key={id}>
            <ResourceIcon id={id} />
            {sign}
            {formatAmount(report[id], lang)}
          </span>
        ))}
      {report.troops > 0 && <span>{lostCells(lang, report.troops)}</span>}
      {report.lost > 0 && (
        <span>
          {formatAmount(report.lost, lang)} {t("reports.overflow")}
        </span>
      )}
    </span>
  );
}

/**
 * Un rapport, sur une ligne (ADR 0144) : le portrait d'en face, ce qui s'est passé, quand, ce
 * qu'on y a gagné ou perdu. Un combat se touche : son récit s'ouvre, avec ce qu'on peut faire
 * ensuite. Un rapport sans combat dit tout sur sa ligne ; un espionnage, ce que la sonde a vu
 * (ADR 0146).
 */
export function JournalRow({ state, lang, report, fresh = false, onRead, onFoe }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const ago = t("reports.ago").replace("{t}", formatAway(state.now - report.at, lang));
  const text = (
    <span className="story-row-text">
      <strong className="story-row-title">{reportTitle(lang, state, report)}</strong>
      <span className="story-row-time">{storyWhen(lang, report.kind, ago)}</span>
      <ReportGains report={report} lang={lang} />
    </span>
  );
  const mark = fresh && (
    <span className="story-row-new" data-testid="journal-new">
      <span className="story-row-sr">{t("story.unread")}</span>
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
          </span>
          {text}
          {mark}
          <LineIcon name="next" size={20} />
          <span className="story-row-sr">{t("story.read")}</span>
        </button>
      </li>
    );
  }
  const why = turnbackWhy(lang, report);
  const rival = foeOf(report);
  return (
    <li className={rowClass} data-testid="journal-row" data-kind={report.kind}>
      <div className="story-row-still">
        {text}
        {mark}
      </div>
      {why !== null && (
        <p className="story-row-note" data-testid="journal-turnback">
          {why}
        </p>
      )}
      {spyLines(lang, report).map((line) => (
        <p key={line} className="story-row-note" data-testid="journal-spy">
          {line}
        </p>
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
          {t("reports.foeOnly").replace("{name}", rivalName(state, rival) || t("reports.someone"))}
        </button>
      )}
    </li>
  );
}
