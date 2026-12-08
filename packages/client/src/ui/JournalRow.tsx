import { rivalName } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import type { Order, OrganelleId, TextKey } from "@o27/data";
import { formatCoords } from "../game/coords";
import { noteGesture } from "../game/gestures";
import { againOrder, againRefusal, foeOf, missingForce } from "../game/journal";
import { formatAmount, formatAway, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";
import { hasBattle, reportTitle } from "../game/reportText";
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
  const foe = foeOf(report);
  const missing = missingForce(report);
  const again = actions.onOrder === undefined ? null : againOrder(report);
  const refusal = again === null ? null : againRefusal(state, again);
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
      {again !== null && refusal !== null && (
        <p className="journal-refusal" data-testid="journal-again-refusal">
          {t(refusal)}
        </p>
      )}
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
        {again !== null && refusal === null && actions.onOrder !== undefined && (
          <button
            type="button"
            className="link-button"
            data-testid="journal-again"
            onClick={() => {
              if (actions.onOrder?.(again) === true) noteGesture("again");
            }}
          >
            {t("reports.again")} <span aria-hidden="true">↻</span>
          </button>
        )}
        {missing !== null && actions.onOpenOrganelle !== undefined && (
          <button
            type="button"
            className="link-button"
            data-testid="journal-loss-fix"
            onClick={() => {
              noteGesture("lossFix");
              actions.onOpenOrganelle?.("nursery");
            }}
          >
            {t("reports.missingGo")} →
          </button>
        )}
        {foe !== null && actions.onFoe !== undefined && (
          <button
            type="button"
            className="link-button"
            data-testid="journal-foe"
            onClick={() => {
              actions.onFoe?.(foe);
            }}
          >
            {t("reports.foeOnly").replace("{name}", rivalName(state, foe) || t("reports.someone"))}
          </button>
        )}
      </div>
    </li>
  );
}
