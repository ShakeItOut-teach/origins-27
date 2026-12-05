import type { CheatJudgment } from "@o27/data";
import { useState } from "react";
import type { CheatOutcome } from "../game/cheat";
import { judgmentOf, startChoices } from "../game/cheat-judge";
import type { CheatChoices, CheatReportRead } from "../game/cheat-judge";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { CheatJudgeChoose } from "./CheatJudgeChoose";
import { CheatJudgeConfirm } from "./CheatJudgeConfirm";
import "./CheatJudge.css";

interface Props {
  readonly report: CheatReportRead;
  readonly lang: Lang;
  /** Un autre bouton de l'onglet attend le serveur. */
  readonly disabled: boolean;
  readonly onJudge: (judgment: CheatJudgment) => Promise<CheatOutcome>;
}

type Step = "closed" | "choose" | "confirm";

/**
 * « Triche » sur un signalement (tâche R-142d2 ; spécification R-142, partie 6.2) : un verdict par
 * compte, puis une confirmation qui dit ce qui va arriver à chacun (règle F-13). « Tricheur »
 * n'est proposé qu'au compte à qui il est possible. Un choix refusé ou une panne se disent ici.
 */
export function CheatJudge({ report, lang, disabled, onJudge }: Props) {
  const [step, setStep] = useState<Step>("closed");
  const [choices, setChoices] = useState<CheatChoices>(() => startChoices(report));
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<CheatOutcome | null>(null);
  const judgment = judgmentOf(report, choices);

  if (step === "closed") {
    return (
      <button
        type="button"
        className="button button-small"
        disabled={disabled}
        data-testid="cheat-judge"
        onClick={() => {
          setStep("choose");
        }}
      >
        {translate(lang, "cheat.judge")}
      </button>
    );
  }

  const confirm = (): void => {
    if (judgment === null) return;
    setBusy(true);
    setOutcome(null);
    void onJudge(judgment).then((result) => {
      setBusy(false);
      setOutcome(result);
    });
  };

  return (
    <div className="cheat-judge" data-testid="cheat-judge-form">
      {step === "choose" ? (
        <CheatJudgeChoose
          report={report}
          choices={choices}
          lang={lang}
          onChange={setChoices}
          onNext={() => {
            setStep("confirm");
          }}
          onBack={() => {
            setStep("closed");
            setChoices(startChoices(report));
          }}
        />
      ) : (
        <CheatJudgeConfirm
          report={report}
          choices={choices}
          lang={lang}
          waiting={busy || disabled}
          outcome={outcome}
          onConfirm={confirm}
          onBack={() => {
            setStep("choose");
            setOutcome(null);
          }}
        />
      )}
    </div>
  );
}
