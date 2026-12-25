import { closingStarted } from "../game/closing-stats";
import type { ClosingStats } from "../game/closing-stats";
import type { GameStats } from "../game/community";
import type { GuardKey } from "../game/guardText";
import { AllianceStatsList } from "./AllianceStats";
import { GestureStatsList } from "./GestureStats";
import { MoveStatsList } from "./MoveStats";
import { NotifyStatsList } from "./NotifyStats";

/**
 * La vie de la saison sur l'écran du gardien : ses alliances, sa clôture, s'il y en a, puis
 * les gestes faits à l'écran, dont les onglets ouverts (ADR 0062), les notifications (QV-20) et
 * le déménagement vers la nouvelle adresse (ADR 0132).
 */
export function SeasonStatsLists({
  t,
  stats: { alliances, closing, gestures, notifications, moves },
}: {
  readonly t: (key: GuardKey) => string;
  readonly stats: Pick<GameStats, "alliances" | "closing" | "gestures" | "notifications" | "moves">;
}) {
  return (
    <>
      {alliances !== null && <AllianceStatsList t={t} alliances={alliances} />}
      {closing !== null && <ClosingStatsList t={t} closing={closing} />}
      {gestures !== null && <GestureStatsList t={t} gestures={gestures} />}
      <NotifyStatsList t={t} notifications={notifications} />
      <MoveStatsList t={t} moves={moves} />
    </>
  );
}

/**
 * La clôture de la saison sur l'écran du gardien (R-139, tâche A4) : elle montre qu'une clôture
 * attend, tant que l'appel planifié n'existe pas (spécification fin de saison, partie 4.3,
 * point 8). Rien avant que la première partie soit prise.
 */
export function ClosingStatsList({
  t,
  closing,
}: {
  readonly t: (key: GuardKey) => string;
  readonly closing: ClosingStats;
}) {
  if (!closingStarted(closing)) return null;
  const rows: readonly (readonly [GuardKey, number | string, string])[] = [
    ["stats.closing.toFreeze", closing.toFreeze, ""],
    ["stats.closing.frozen", closing.frozen, ""],
    ["stats.closing.setAside", closing.setAside, ""],
    [
      "stats.closing.worlds",
      closing.countedWorlds,
      t("stats.closing.queued").replace("{n}", String(closing.worlds)),
    ],
    [
      "stats.closing.podium",
      t(closing.podiumReady ? "stats.closing.ready" : "stats.closing.counting"),
      "",
    ],
    ["stats.closing.ranks", closing.ranks, ""],
  ];
  return (
    <section data-testid="stats-closing">
      <h3 className="sheet-title">{t("stats.closing.title")}</h3>
      <ul className="stat-list">
        {rows.map(([key, value, note]) => (
          <li key={key}>
            <span>{t(key)}</span>
            <strong>{value}</strong>
            <small>{note}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}
