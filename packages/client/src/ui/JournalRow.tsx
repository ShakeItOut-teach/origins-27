import { rivalName } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import type { Order, OrganelleId, TextKey } from "@o27/data";
import { formatCoords } from "../game/coords";
import { noteGesture } from "../game/gestures";
import { againChoiceKept, foeOf, missingForce } from "../game/journal";
import type { AgainChoice } from "../game/journal";
import { formatAmount, formatAway, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";
import { hasBattle, reportTitle, turnbackWhy } from "../game/reportText";
import type { BattleReport } from "../game/reportText";

/** Ce rapport raconte-t-il une perte de réserves plutôt qu'un gain ? */
function isTaken(report: Report): boolean {
  return !report.won && (report.kind === "defense" || report.kind === "leviathan");
}

export interface RowActions {
  readonly onOpenBattle: (report: BattleReport) => void;
  /** Ne garder que les rapports avec ce rival (QV-05). */
  readonly onFoe?: (foe: string) => void;
  readonly onOrder?: (order: Order) => boolean;
  readonly onOpenOrganelle?: (id: OrganelleId) => void;
}

interface Props extends RowActions {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly report: Report;
}

/** Ce qui a été gagné ou pris, et les cellules perdues. */
export function ReportGains({ report, lang }: { readonly report: Report; readonly lang: Lang }) {
  const t = (key: TextKey): string => translate(lang, key);
  const sign = isTaken(report) ? "−" : "+";
  return (
    <p className="journal-detail">
      {(["sugar", "bricks", "proteins"] as const)
        .filter((id) => report[id] > 0)
        .map((id) => (
          <span key={id}>
            <ResourceIcon id={id} />
            {sign}
            {formatAmount(report[id], lang)}
          </span>
        ))}
      {report.troops > 0 && (
        <span>
          {report.troops} {t("reports.cells")}
        </span>
      )}
      {report.lost > 0 && (
        <span>
          {formatAmount(report.lost, lang)} {t("reports.overflow")}
        </span>
      )}
    </p>
  );
}

/** Un rapport : ce qui s'est passé, ce qu'on y a gagné, et ce qu'on peut faire ensuite. */
export function JournalRow({ state, lang, report, ...actions }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const missing = missingForce(report);
  const again = againChoiceKept(state, report, actions.onOrder !== undefined);
  return (
    <li
      className={`journal-row is-${report.kind} ${report.won ? "is-won" : "is-lost"}`}
      data-testid="journal-row"
      data-kind={report.kind}
      data-won={report.won}
    >
      <div className="journal-head">
        <strong>{reportTitle(lang, state, report)}</strong>
        <span className="journal-time">
          {t("reports.ago").replace("{t}", formatAway(state.now - report.at, lang))}
        </span>
      </div>
      <ReportGains report={report} lang={lang} />
      <ReportNotes {...{ report, lang, missing, again }} />
      <div className="journal-actions">
        {hasBattle(report) && (
          <button
            type="button"
            className="link-button journal-battle"
            data-testid="journal-battle"
            onClick={() => {
              actions.onOpenBattle(report);
            }}
          >
            {t("battle.open")} →
          </button>
        )}
        <NextButtons {...{ state, lang, report, missing, again, actions }} />
      </div>
    </li>
  );
}

interface NotesProps {
  readonly report: Report;
  readonly lang: Lang;
  readonly missing: number | null;
  readonly again: AgainChoice | null;
}

/** Ce que le rapport dit en plus : d'où venait le rival, la force qui manquait, un refus. */
function ReportNotes({ report, lang, missing, again }: NotesProps) {
  const t = (key: TextKey): string => translate(lang, key);
  const why = turnbackWhy(lang, report);
  return (
    <>
      {why !== null && (
        <p className="journal-turnback" data-testid="journal-turnback">
          {why}
        </p>
      )}
      {(report.kind === "raid" || report.kind === "defense") &&
        report.battle?.foeAt !== undefined && (
          <p className="journal-detail" data-testid="journal-foe-at">
            {t(`reports.foeAt.${report.kind}`).replace(
              "{at}",
              formatCoords(lang, report.battle.foeAt),
            )}
          </p>
        )}
      {missing !== null && (
        <p className="journal-missing" data-testid="journal-missing">
          {t("reports.missing").replace("{n}", formatCount(missing, lang))}
        </p>
      )}
      {again !== null && again.refusal !== null && (
        <p className="journal-refusal" data-testid="journal-again-refusal">
          {t(again.refusal)}
        </p>
      )}
    </>
  );
}

interface NextProps {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly report: Report;
  readonly missing: number | null;
  readonly again: AgainChoice | null;
  readonly actions: Omit<RowActions, "onOpenBattle">;
}

/** Les gestes qui suivent un rapport : refaire, se renforcer, ne voir que ce rival. */
function NextButtons({ state, lang, report, missing, again, actions }: NextProps) {
  const t = (key: TextKey): string => translate(lang, key);
  const foe = foeOf(report);
  const { onOrder, onOpenOrganelle, onFoe } = actions;
  return (
    <>
      {again !== null && again.order !== null && onOrder !== undefined && (
        <button
          type="button"
          className="link-button"
          data-testid="journal-again"
          onClick={() => {
            if (onOrder(again.order)) noteGesture("again");
          }}
        >
          {t("reports.again")} <span aria-hidden="true">↻</span>
        </button>
      )}
      {missing !== null && onOpenOrganelle !== undefined && (
        <button
          type="button"
          className="link-button"
          data-testid="journal-loss-fix"
          onClick={() => {
            noteGesture("lossFix");
            onOpenOrganelle("nursery");
          }}
        >
          {t("reports.missingGo")} →
        </button>
      )}
      {foe !== null && onFoe !== undefined && (
        <button
          type="button"
          className="link-button"
          data-testid="journal-foe"
          onClick={() => {
            onFoe(foe);
          }}
        >
          {t("reports.foeOnly").replace("{name}", rivalName(state, foe) || t("reports.someone"))}
        </button>
      )}
    </>
  );
}
