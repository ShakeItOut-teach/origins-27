import { CHEAT } from "@o27/data";
import { judgmentOf } from "../game/cheat-judge";
import type { CheatChoices, CheatReportRead } from "../game/cheat-judge";
import { cheatText } from "../game/cheat-text";
import { guardScreenText } from "../game/guardText";
import type { Lang } from "../game/text";
import { CheatVerdicts } from "./CheatVerdicts";

interface Props {
  readonly report: CheatReportRead;
  readonly choices: CheatChoices;
  readonly lang: Lang;
  readonly onChange: (choices: CheatChoices) => void;
  readonly onNext: () => void;
  readonly onBack: () => void;
}

/**
 * Le premier temps de « Triche » (tâche R-142d2) : un verdict par compte. « Voir ce qui va
 * arriver » reste éteint tant que personne n'est tricheur ou nourrissière, et la raison est
 * écrite à côté (règle F-03).
 */
export function CheatJudgeChoose({ report, choices, lang, onChange, onNext, onBack }: Props) {
  const ready = judgmentOf(report, choices) !== null;
  return (
    <>
      <p className="account-note">
        {cheatText("cheat.judge.intro", CHEAT.friendsGapPercent, lang)}
      </p>
      <CheatVerdicts report={report} choices={choices} lang={lang} onChange={onChange} />
      {!ready && (
        <p className="account-note" data-testid="cheat-judge-need">
          {guardScreenText(lang, "cheat.judge.needOne")}
        </p>
      )}
      <div className="cheat-judge-actions">
        <button
          type="button"
          className="button button-small"
          disabled={!ready}
          data-testid="cheat-judge-next"
          onClick={onNext}
        >
          {guardScreenText(lang, "cheat.judge.next")}
        </button>
        <button type="button" className="link-button" onClick={onBack}>
          {guardScreenText(lang, "cheat.judge.back")}
        </button>
      </div>
    </>
  );
}
