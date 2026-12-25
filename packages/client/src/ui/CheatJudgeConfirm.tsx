import type { CheatOutcome } from "../game/cheat";
import { judgmentSummary } from "../game/cheat-judge";
import type { CheatChoices, CheatReportRead } from "../game/cheat-judge";
import { guardScreenText } from "../game/guardText";
import type { GuardKey } from "../game/guardText";
import type { Lang } from "../game/text";

interface Props {
  readonly report: CheatReportRead;
  readonly choices: CheatChoices;
  readonly lang: Lang;
  /** Le serveur n'a pas encore répondu, ou un autre bouton de l'onglet l'attend. */
  readonly waiting: boolean;
  /** La réponse d'avant : un refus ou une panne se disent ici (règle F-05). */
  readonly outcome: CheatOutcome | null;
  readonly onConfirm: () => void;
  readonly onBack: () => void;
}

/**
 * Le second temps de « Triche » (tâche R-142d2 ; règle F-13) : ce qui va arriver à chaque compte,
 * que ce choix ne se défait pas, puis « Confirmer » ou « Revenir ».
 */
export function CheatJudgeConfirm(props: Props) {
  const { report, choices, lang, waiting, outcome } = props;
  const t = (key: GuardKey): string => guardScreenText(lang, key);
  return (
    <>
      <h4 className="sheet-title">{t("cheat.judge.confirmTitle")}</h4>
      <ul className="cheat-judge-summary" data-testid="cheat-judge-summary">
        {judgmentSummary(report, choices, lang).map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ul>
      <p className="account-note">{t("cheat.judge.confirmNote")}</p>
      {(outcome === "refused" || outcome === "failed") && (
        <p className="account-error" role="alert" data-testid={`cheat-judge-${outcome}`}>
          {t(outcome === "refused" ? "cheat.judge.refused" : "cheat.failed")}
        </p>
      )}
      <div className="cheat-judge-actions">
        <button
          type="button"
          className="button button-small"
          disabled={waiting}
          data-testid="cheat-judge-confirm"
          onClick={props.onConfirm}
        >
          {t("cheat.judge.confirm")}
        </button>
        <button type="button" className="link-button" disabled={waiting} onClick={props.onBack}>
          {t("cheat.judge.back")}
        </button>
      </div>
    </>
  );
}
