import { battleAdvice } from "@o27/core";
import type { Battle, PlayerState, Report } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { formatAway, formatCount, translate } from "../game/text";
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
  readonly names?: { readonly attacker: string; readonly defender: string; readonly title: string };
}

/** Remplace chaque {clé} d'un texte par sa valeur. */
function fill(text: string, values: Readonly<Record<string, string>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
}

/** Le rapport d'un combat, en entier : les deux camps, leurs forces, et la clé de l'issue. */
export function BattleSheet({ state, lang, report, onClose, names }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const n = (value: number): string => formatCount(value, lang);
  const battle = report.battle;
  const advice = battleAdvice(battle);
  const attack = battle.attacker.total;
  const defense = battle.defender.total;
  const attackShare = Math.round((100 * attack) / Math.max(1, attack + defense));
  const raid = battle.mine === "attacker";

  // La clé : la phrase qui dit pourquoi le combat a tourné ainsi.
  const key = fill(t(`battle.key.${raid ? "raid" : "defense"}${advice.won ? "Won" : "Lost"}`), {
    a: n(attack),
    d: n(defense),
    m: n(advice.margin),
    p: String(advice.marginPercent),
  });
  const tips: string[] = [];
  if (!advice.won && advice.troop !== null) {
    tips.push(
      fill(t(raid ? "battle.advice.troops" : "battle.advice.home"), {
        n: n(advice.troopCount),
        troop: t(`troop.${advice.troop}.name`),
      }),
    );
  }
  if (!advice.won && advice.troop === null) tips.push(t("battle.advice.none"));
  if (advice.strikeWouldWin) {
    tips.push(
      fill(t("battle.advice.strike"), { p: String(BALANCE.rivals.raid.strikeAttackPercent) }),
    );
  }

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

      <div className="battle-scale" aria-hidden="true">
        <span className="battle-scale-attack" style={{ width: `${String(attackShare)}%` }} />
      </div>
      <p className="battle-scale-legend" data-testid="battle-share">
        <span>
          {t("battle.attack")} {n(attack)} · {attackShare} %
        </span>
        <span>
          {t("battle.defense")} {n(defense)} · {100 - attackShare} %
        </span>
      </p>

      <BattleDetail state={state} lang={lang} report={report} names={names} />
    </SheetFrame>
  );
}
