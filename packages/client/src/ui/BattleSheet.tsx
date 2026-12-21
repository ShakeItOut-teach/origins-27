import { battleAdvice } from "@o27/core";
import type { Battle, PlayerState, Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { battleDetail, detailIcons, detailRules } from "../game/battleDetail";
import { battleKey } from "../game/battleKey";
import { storyFoe } from "../game/story";
import { factIcons, legendOf, line } from "../game/facts";
import type { Fact } from "../game/facts";
import { reportAgo, reportHead } from "../game/reportFacts";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { BattleDetail } from "./BattleDetail";
import { BattleFoeAt } from "./BattleFoeAt";
import { FactView } from "./FactView";
import { useLegend } from "../game/useLegend";
import { IconLegend, LegendButton } from "./IconLegend";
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
 * Qui contre qui, en icônes et en noms (G-60) ; la phrase entière à voix haute. L'issue a sa
 * propre icône à côté : on ne la répète pas ici.
 */
function titleFact(
  lang: Lang,
  state: PlayerState,
  report: Props["report"],
  names: Props["names"],
): Fact {
  if (names !== undefined) {
    return {
      label: names.title,
      parts: [
        { icon: line("attack") },
        { name: names.attacker },
        { icon: line("defense") },
        { name: names.defender },
      ],
    };
  }
  const head = reportHead(lang, state, report);
  const outcome = (icon: Fact["parts"][number]["icon"]): boolean =>
    icon?.kind === "line" && (icon.name === "won" || icon.name === "beaten");
  return { label: head.label, parts: head.parts.filter((part) => !outcome(part.icon)) };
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
  const legend = useLegend("legendBattle");
  const outcome: Fact = {
    label: t(advice.won ? "battle.won" : "battle.lost"),
    parts: [{ icon: line(advice.won ? "won" : "beaten") }],
  };
  const keyFact: Fact = { label: key, parts: [{ icon: line("key") }, ...gap] };
  const title = titleFact(lang, state, report, names);
  // La légende ne se calcule qu'ouverte (F-16).
  const entries = legend.open
    ? legendOf(lang, [
        ...factIcons([outcome, title, keyFact, ...tips]),
        ...(names === undefined && battle.foeAt !== undefined ? [line("place")] : []),
        ...detailIcons(detail),
      ])
    : [];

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
        <FactView className="battle-title" fact={title} testId="battle-title" />
        <FactView className="journal-time" fact={reportAgo(lang, state, report.at)} />
        <LegendButton legend={legend} label={t("legend.open")} />
      </div>
      <IconLegend legend={legend} label={t("legend.title")} entries={entries}>
        {(legend.open ? detailRules(lang, battle, detail.simulated) : []).map((rule) => (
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

      <BattleDetail
        lang={lang}
        detail={detail}
        mine={battle.mine}
        foe={storyFoe(state, report, battle).camp}
      />
    </SheetFrame>
  );
}
