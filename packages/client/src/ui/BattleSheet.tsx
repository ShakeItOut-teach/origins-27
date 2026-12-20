import { battleAdvice } from "@o27/core";
import type { Battle, PlayerState, Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { battleKey } from "../game/battleKey";
import { formatAway, translate } from "../game/text";
import type { Lang } from "../game/text";
import { BattleDetail } from "./BattleDetail";
import { BattleFoeAt } from "./BattleFoeAt";
import { reportTitle } from "../game/reportText";
import { SheetFrame } from "./SheetFrame";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly report: Report & { readonly battle: Battle };
  readonly onClose: () => void;
  /**
   * Un combat entre deux autres humains (lu dans le fil d'alliance) : les noms des deux camps,
   * et le titre. Sans eux, le joueur est l'un des deux camps.
   */
  readonly names?:
    { readonly attacker: string; readonly defender: string; readonly title: string } | undefined;
}

/** Le rapport d'un combat, en entier : les deux camps, leurs forces, et la clé de l'issue. */
export function BattleSheet({ state, lang, report, onClose, names }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const battle = report.battle;
  const advice = battleAdvice(battle);
  // La clé : la phrase qui dit pourquoi le combat a tourné ainsi.
  const { key, tips } = battleKey(lang, battle, t);

  return (
    <SheetFrame
      title={t("battle.title")}
      testId="battle-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      <div className={`battle-verdict ${advice.won ? "is-won" : "is-lost"}`}>
        <strong data-testid="battle-outcome">
          {advice.won ? t("battle.won") : t("battle.lost")}
        </strong>
        <span>{names?.title ?? reportTitle(lang, state, report)}</span>
        <span className="journal-time">
          {t("reports.ago").replace("{t}", formatAway(state.now - report.at, lang))}
        </span>
      </div>

      {names === undefined && (
        <BattleFoeAt lang={lang} battle={battle} at={report.at} onClose={onClose} />
      )}
      <section className="battle-key" data-testid="battle-key">
        <h3>{t("battle.keyTitle")}</h3>
        <p>{key}</p>
        {tips.map((tip) => (
          <p key={tip} className="battle-tip" data-testid="battle-tip">
            {tip}
          </p>
        ))}
      </section>

      <BattleDetail state={state} lang={lang} report={report} names={names} />
    </SheetFrame>
  );
}
