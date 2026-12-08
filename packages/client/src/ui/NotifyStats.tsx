import type { TextKey } from "@o27/data";
import type { NotifyKindStats } from "../game/notify-stats";
import { fillText } from "../game/researchTree";
import { NOTIFY } from "@o27/data";
import "./NotifyStats.css";

const KIND_TEXT: Readonly<Record<NotifyKindStats["kind"], TextKey>> = {
  attack: "notify.kind.attack",
  shield: "notify.kind.shield",
  build: "notify.kind.build",
};

/**
 * Les notifications sur le téléphone, sur l'écran du gardien (QV-20, ADR 0083) : par sorte, les
 * abonnés du moment, puis sur sept jours les envois, les jeux ouverts dans l'heure, les
 * abonnements, les désabonnements, les appareils perdus et les notifications jetées en retard.
 * Rien si le serveur ne l'a pas dit.
 */
export function NotifyStatsList({
  t,
  notifications,
}: {
  readonly t: (key: TextKey) => string;
  readonly notifications: readonly NotifyKindStats[] | null;
}) {
  if (notifications === null) return null;
  return (
    <section data-testid="stats-notify">
      <h3 className="sheet-title">{t("stats.notify.title")}</h3>
      <p className="sheet-note">{t("stats.notify.text")}</p>
      <ul className="stat-list notify-stats">
        {notifications.map((row) => (
          <li key={row.kind}>
            <span>{fillText(t(KIND_TEXT[row.kind]), { minutes: NOTIFY.shieldLeadMinutes })}</span>
            <strong>{row.subscribers}</strong>
            <small>
              {fillText(t("stats.notify.row"), {
                sent: row.sent,
                visits: row.visits,
                subscribed: row.subscribed,
                unsubscribed: row.unsubscribed,
                lost: row.lost,
                late: row.late,
              })}
            </small>
          </li>
        ))}
      </ul>
    </section>
  );
}
