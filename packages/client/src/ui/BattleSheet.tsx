import { battleAdvice } from "@o27/core";
import type { Battle, PlayerState, Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { battleDetail, detailIcons, detailRules } from "../game/battleDetail";
import { battleKey } from "../game/battleKey";
import { factIcons, legendOf, line } from "../game/facts";
import type { Fact } from "../game/facts";
import { reportAgo } from "../game/reportFacts";
import { reportTitle } from "../game/reportText";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { BattleDetail } from "./BattleDetail";
import { BattleFoeAt } from "./BattleFoeAt";
import { FactView } from "./FactView";
import { IconLegend, LegendButton, useLegend } from "./IconLegend";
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

/**
 * Le rapport d'un combat, en entier : l'issue, la clé, les deux camps et leurs forces, en icônes
 * et en chiffres (ADR 0146, G-60). Le « ? » ouvre la légende, avec les règles du combat.
 */
export function BattleSheet({ state, lang, report, onClose, names }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const battle = report.battle;
  const advice = battleAdvice(battle);
  const { key, gap, facts: tips } = battleKey(lang, battle, t);
  const detail = battleDetail(lang, state, report, names);
  const legend = useLegend();
  const outcome: Fact = {
    label: t(advice.won ? "battle.won" : "battle.lost"),
    parts: [{ icon: line(advice.won ? "won" : "beaten") }],
  };
  const keyFact: Fact = { label: key, parts: [{ icon: line("key") }, ...gap] };
  const icons = [
    ...factIcons([outcome, keyFact, ...tips]),
    ...(names === undefined && battle.foeAt !== undefined ? [line("place")] : []),
    ...detailIcons(detail),
  ];

  return (
    <SheetFrame
      title={t("battle.title")}
      testId="battle-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      <div className={`battle-verdict ${advice.won ? "is-won" : "is-lost"}`}>
        <strong data-testid="battle-outcome">
          <FactView fact={outcome} />
        </strong>
        <span>{names?.title ?? reportTitle(lang, state, report)}</span>
        <FactView className="journal-time" fact={reportAgo(lang, state, report.at)} />
        <LegendButton legend={legend} label={t("legend.open")} />
      </div>
      <IconLegend legend={legend} label={t("legend.title")} entries={legendOf(lang, icons)}>
        {detailRules(lang, battle, detail.simulated).map((rule) => (
          <p key={rule}>{rule}</p>
        ))}
      </IconLegend>

      {names === undefined && (
        <BattleFoeAt lang={lang} battle={battle} at={report.at} onClose={onClose} />
      )}
      <section className="battle-key" data-testid="battle-key">
        <FactView fact={keyFact} />
        {tips.map((tip) => (
          <FactView key={tip.label} className="battle-tip" fact={tip} testId="battle-tip" />
        ))}
      </section>

      <BattleDetail lang={lang} detail={detail} />
    </SheetFrame>
  );
}
