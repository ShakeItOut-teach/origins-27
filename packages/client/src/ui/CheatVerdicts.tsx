import { choiceOf, choose, verdictName, verdictsFor } from "../game/cheat-judge";
import type { CheatChoices, CheatReportRead } from "../game/cheat-judge";
import { cheatName } from "../game/cheat-text";
import type { Lang } from "../game/text";

interface Props {
  readonly report: CheatReportRead;
  readonly choices: CheatChoices;
  readonly lang: Lang;
  readonly onChange: (choices: CheatChoices) => void;
}

/**
 * Le choix de « Triche », compte par compte (tâche R-142d2) : un groupe de boutons par compte,
 * celui qui est choisi marqué « appuyé » (pas par la couleur seule, règle F-11). « Tricheur »
 * n'apparaît que pour le compte à qui il est possible.
 */
export function CheatVerdicts({ report, choices, lang, onChange }: Props) {
  return (
    <>
      {report.comptes.map((account, index) => (
        <div
          key={account.numero ?? index}
          className="cheat-judge-account"
          role="group"
          aria-label={cheatName(account, lang)}
          data-testid="cheat-judge-account"
        >
          <strong>{cheatName(account, lang)}</strong>
          <div className="cheat-judge-verdicts">
            {verdictsFor(account).map((verdict) => (
              <button
                key={verdict}
                type="button"
                className="cheat-judge-verdict"
                aria-pressed={choiceOf(choices, account) === verdict}
                data-testid={`cheat-verdict-${verdict}`}
                onClick={() => {
                  onChange(choose(choices, account, verdict));
                }}
              >
                {verdictName(verdict, lang)}
              </button>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
