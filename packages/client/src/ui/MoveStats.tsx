import type { GuardKey } from "../game/guardText";
import type { MoveStats } from "../game/move-stats";

const ROWS: readonly (readonly [keyof MoveStats, GuardKey])[] = [
  ["given", "stats.move.given"],
  ["moved", "stats.move.moved"],
  ["same", "stats.move.same"],
  ["conflict", "stats.move.conflict"],
  ["expired", "stats.move.expired"],
];

/**
 * Le déménagement vers la nouvelle adresse sur l'écran du gardien (ADR 0132) : trente jours de
 * totaux, des codes faits aux parties arrivées et aux échecs. Rien si le serveur ne l'a pas dit.
 */
export function MoveStatsList({
  t,
  moves,
}: {
  readonly t: (key: GuardKey) => string;
  readonly moves: MoveStats | null;
}) {
  if (moves === null) return null;
  return (
    <section data-testid="stats-move">
      <h3 className="sheet-title">{t("stats.move.title")}</h3>
      <p className="sheet-note">{t("stats.move.text")}</p>
      <ul className="stat-list">
        {ROWS.map(([field, key]) => (
          <li key={field}>
            <span>{t(key)}</span>
            <strong>{moves[field]}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}
