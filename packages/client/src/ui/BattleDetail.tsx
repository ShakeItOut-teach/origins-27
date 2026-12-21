import type { TextKey } from "@o27/data";
import { COLUMNS } from "../game/battleDetail";
import { line } from "../game/facts";
import type { Detail, DetailSide } from "../game/battleDetail";
import type { StoryCamp } from "../game/story";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { TroopIcon } from "./TroopGlyph";
import "./BattleDetail.css";

interface Props {
  readonly lang: Lang;
  /** Le détail tiré du rapport (`game/battleDetail.ts`) : l'écran qui le montre en fait la légende. */
  readonly detail: Detail;
  /** Le camp du joueur (ou de l'allié, dans le fil de l'alliance) : sa part prend la signature. */
  readonly mine: DetailSide["id"];
  /** L'autre camp : un organisme du monde ou un autre joueur, chacun sa teinte (G-59). */
  readonly foe: StoryCamp;
}

/**
 * Le détail chiffré d'un combat, en icônes et en chiffres (ADR 0146, G-60) : la part de chaque
 * camp, ses cellules filles, ce qui s'ajoute à sa force, ses pertes, le butin. Le même dans le
 * rapport entier et dans le récit (ADR 0144), où il est replié. Les règles du combat sont dans
 * la légende du « ? » de l'écran.
 */
export function BattleDetail({ lang, detail, mine, foe }: Props) {
  // Chaque part a la teinte de qui la tient, jamais celle de l'attaque ou de la défense (G-59).
  const camp = (id: DetailSide["id"]): string => (id === mine ? "is-mine" : `is-${foe}`);
  return (
    <>
      <div className="battle-scale" aria-hidden="true" data-testid="battle-scale">
        <span
          className={`battle-scale-part ${camp("attacker")}`}
          style={{ width: `${String(detail.attackShare)}%` }}
        />
        <span
          className={`battle-scale-part ${camp("defender")}`}
          style={{ width: `${String(100 - detail.attackShare)}%` }}
        />
      </div>
      <p className="battle-scale-legend" data-testid="battle-share">
        {detail.share.map((fact) => (
          <FactView key={fact.label} fact={fact} />
        ))}
      </p>
      {detail.sides.map((side) => (
        <SideView key={side.id} lang={lang} side={side} />
      ))}
      {(detail.loot !== null || detail.overflow !== null) && (
        <section className="battle-side">
          {detail.loot !== null && (
            <FactView className="battle-loot" fact={detail.loot} testId="battle-loot" />
          )}
          {detail.overflow !== null && <FactView className="battle-note" fact={detail.overflow} />}
        </section>
      )}
    </>
  );
}

/** Un camp du combat : ses cellules filles, ce qui s'ajoute à sa force, ses pertes. */
function SideView({ lang, side }: { readonly lang: Lang; readonly side: DetailSide }) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <section
      className={`battle-side${side.mine ? " is-mine" : ""}`}
      data-testid={`battle-${side.id}`}
    >
      <h3>
        <FactView fact={side.head} />
      </h3>
      {side.troops.length > 0 && (
        <table className="battle-table">
          <thead>
            <tr>
              {COLUMNS(side.id).map(([name, icon]) => (
                <th key={name}>
                  {icon === null ? (
                    <span className="voice-only">{t(name)}</span>
                  ) : (
                    <FactView fact={{ label: t(name), parts: [{ icon: line(icon) }] }} />
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {side.troops.map((entry) => (
              <tr key={entry.troop} data-testid="battle-troop">
                <td>
                  <span role="img" aria-label={entry.name} className="battle-troop">
                    <TroopIcon id={entry.troop} size={24} />
                  </span>
                  {entry.strong !== null && (
                    <span className="battle-strong" title={t("battle.strong")}>
                      {entry.strong}
                    </span>
                  )}
                </td>
                <td>{entry.count}</td>
                <td>
                  {entry.force}
                  <small>{entry.each}</small>
                </td>
                <td>{entry.share}</td>
                <td className={entry.hasLost ? "is-lost" : ""}>{entry.lost}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {side.empty !== null && <FactView className="battle-note" fact={side.empty} />}
      {side.lines.length > 0 && (
        <ul className="battle-lines">
          {side.lines.map((fact, index) => (
            <li key={`${fact.label}-${String(index)}`}>
              <FactView fact={fact} />
            </li>
          ))}
        </ul>
      )}
      {side.losses.map((fact) => (
        <FactView
          key={fact.label}
          className="battle-losses"
          fact={fact}
          testId={`battle-losses-${side.id}`}
        />
      ))}
    </section>
  );
}
