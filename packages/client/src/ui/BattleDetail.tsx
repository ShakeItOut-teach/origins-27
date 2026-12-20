import { onLand, rivalName } from "@o27/core";
import type { Battle, BattleLine, BattleSide, PlayerState, Report } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { battleRuleNumbers } from "../game/battleRules";
import { landWordKey } from "../game/eventNames";
import { formatAmount, formatCount, formatSigned, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly report: Report & { readonly battle: Battle };
  /** Un combat entre deux autres humains : les noms des deux camps. */
  readonly names?: { readonly attacker: string; readonly defender: string } | undefined;
}

/** Remplace chaque {clé} d'un texte par sa valeur. */
function fill(text: string, values: Readonly<Record<string, string>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
}

/**
 * Le détail chiffré d'un combat : les deux camps, cellule par cellule, ce qui s'ajoute à leur
 * force, les pertes, le butin et les règles. Le même dans le rapport entier et dans le récit
 * (ADR 0144), où il est replié.
 */
export function BattleDetail({ state, lang, report, names }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const n = (value: number): string => formatCount(value, lang);
  const battle = report.battle;
  const raid = battle.mine === "attacker";
  const attack = battle.attacker.total;
  const attackShare = Math.round((100 * attack) / Math.max(1, attack + battle.defender.total));
  const foeName = rivalName(state, report.who) || t("reports.someone");
  const taken = !report.won && !raid;
  const sides: readonly { id: "attacker" | "defender"; side: BattleSide }[] = [
    { id: "attacker", side: battle.attacker },
    { id: "defender", side: battle.defender },
  ];
  return (
    <>
      <div className="battle-scale" aria-hidden="true">
        <span className="battle-scale-attack" style={{ width: `${String(attackShare)}%` }} />
      </div>
      <p className="battle-scale-legend" data-testid="battle-share">
        <span>
          {t("battle.attack")} {n(attack)} · {attackShare} %
        </span>
        <span>
          {t("battle.defense")} {n(battle.defender.total)} · {100 - attackShare} %
        </span>
      </p>

      {sides.map(({ id, side }) => (
        <SideView key={id} {...{ id, side, t, n }} mine={id === battle.mine} land={onLand(state)}>
          {names !== undefined ? names[id] : id === battle.mine ? t("battle.you") : foeName}
        </SideView>
      ))}

      {(["sugar", "bricks", "proteins"] as const).some((id) => report[id] > 0) && (
        <section className="battle-side">
          <h3>{t(taken ? "battle.loot.taken" : "battle.loot.gained")}</h3>
          <p className="journal-detail">
            {(["sugar", "bricks", "proteins"] as const)
              .filter((id) => report[id] > 0)
              .map((id) => (
                <span key={id}>
                  <ResourceIcon id={id} />
                  {formatSigned(taken ? -report[id] : report[id], lang)}
                </span>
              ))}
          </p>
          {report.lost > 0 && (
            <p className="battle-note">
              {formatAmount(report.lost, lang)} {t("reports.overflow")}
            </p>
          )}
        </section>
      )}

      <section className="battle-rules">
        <h3>{t("battle.rulesTitle")}</h3>
        <p>{fill(t(raid ? "battle.rules.raid" : "battle.rules.defense"), battleRuleNumbers())}</p>
      </section>
    </>
  );
}

/** Un camp du combat : ses cellules, ce qui s'ajoute à sa force, ses pertes. */
function SideView(props: {
  readonly id: "attacker" | "defender";
  readonly side: BattleSide;
  readonly mine: boolean;
  readonly land: boolean;
  readonly t: (key: TextKey) => string;
  readonly n: (value: number) => string;
  readonly children: string;
}) {
  const { id, side, mine, t, n } = props;
  return (
    <section className={`battle-side${mine ? " is-mine" : ""}`} data-testid={`battle-${id}`}>
      <h3>
        <span>
          {t(id === "attacker" ? "battle.attack" : "battle.defense")} · {props.children}
        </span>
        <span className="battle-total">{n(side.total)}</span>
      </h3>
      {side.troops.length > 0 && (
        <table className="battle-table">
          <thead>
            <tr>
              <th>{t("battle.col.troop")}</th>
              <th>{t("battle.col.count")}</th>
              <th>{t(id === "attacker" ? "battle.col.attack" : "battle.col.defense")}</th>
              <th>{t("battle.col.share")}</th>
              <th>{t("battle.col.lost")}</th>
            </tr>
          </thead>
          <tbody>
            {side.troops.map((entry) => {
              const total = entry.count * entry.each;
              return (
                <tr key={entry.troop} data-testid="battle-troop">
                  <td>
                    {t(`troop.${entry.troop}.name`)}
                    {entry.strong && (
                      <span
                        className="battle-strong"
                        title={t("battle.strong")}
                      >{` ×${String(BALANCE.hunt.strongMultiplier)}`}</span>
                    )}
                  </td>
                  <td>{n(entry.count)}</td>
                  <td>
                    {n(total)}
                    <small>
                      {n(entry.count)} × {n(entry.each)}
                    </small>
                  </td>
                  <td>{Math.round((100 * total) / Math.max(1, side.total))} %</td>
                  <td className={entry.lost > 0 ? "is-lost" : ""}>
                    {entry.lost > 0 ? t("amount.minus").replace("{n}", n(entry.lost)) : "0"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {side.troops.length === 0 && mine && <p className="battle-note">{t("battle.noTroops")}</p>}
      {side.lines.length > 0 && (
        <ul className="battle-lines">
          {side.lines.map((entry, index) => {
            // La première ligne d'un camp sans cellules est son point de départ : sans signe.
            const start = index === 0 && side.troops.length === 0;
            const value = n(Math.abs(entry.value));
            const signed = entry.value < 0 ? "amount.minus" : "amount.plus";
            return (
              <li key={`${entry.key}-${String(index)}`} data-testid={`battle-line-${entry.key}`}>
                <span>{lineLabel(t, entry, id, props.land)}</span>
                <span>{start ? value : t(signed).replace("{n}", value)}</span>
              </li>
            );
          })}
        </ul>
      )}
      {side.troops.length === 0 && !mine && <p className="battle-note">{t("battle.simulated")}</p>}
      {side.lossPercent !== null && (
        <p className="battle-losses" data-testid={`battle-losses-${id}`}>
          {lossText(t, n, side, id === "attacker")}
        </p>
      )}
    </section>
  );
}

/**
 * Les pertes : la part que le combat prend, puis ce qu'il en reste une fois comptés les
 * pouvoirs qui épargnent des cellules (recherche militaire).
 */
function lossText(
  t: (key: TextKey) => string,
  n: (value: number) => string,
  side: BattleSide,
  attacker: boolean,
): string {
  const size = side.troops.reduce((sum, entry) => sum + entry.count, 0);
  const lost = side.troops.reduce((sum, entry) => sum + entry.lost, 0);
  // L'attaque garde toujours une survivante pour rentrer.
  const most = attacker ? Math.max(0, size - 1) : size;
  const planned = Math.min(most, Math.floor((size * (side.lossPercent ?? 0)) / 100));
  const text = fill(t("battle.losses"), { p: String(side.lossPercent ?? 0), n: n(lost) });
  return planned > lost ? `${text} ${fill(t("battle.spared"), { k: n(planned - lost) })}` : text;
}

function lineLabel(
  t: (key: TextKey) => string,
  entry: BattleLine,
  side: "attacker" | "defender",
  land: boolean,
): string {
  const percent = String(Math.abs(entry.percent));
  // Les renforts d'un allié humain, à son nom.
  if (entry.name !== undefined) return t("battle.line.ally").replace("{name}", entry.name);
  // Entre humains, les bonus d'attaque s'ajoutent à l'attaque au lieu d'affaiblir une garde.
  if (entry.key === "attackBonus" && side === "attacker") {
    return t("battle.line.attackBonusOwn").replace("{p}", percent);
  }
  // Sur la terre ferme, la garde affaiblie l'est par les cendres (ADR 0115).
  return t(landWordKey(land, `battle.line.${entry.key}`)).replace("{p}", percent);
}
