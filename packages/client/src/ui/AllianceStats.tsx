import type { AllianceStats } from "../game/alliance-stats";
import type { GuardKey } from "../game/guardText";

/** Les alliances sur l'écran du gardien : discussion, chefs, guerres. Que des totaux. */
export function AllianceStatsList({
  t,
  alliances,
}: {
  readonly t: (key: GuardKey) => string;
  readonly alliances: AllianceStats;
}) {
  return (
    <section data-testid="stats-alliances">
      <h3 className="sheet-title">{t("stats.alliances.title")}</h3>
      <ul className="stat-list">
        <li>
          <span>{t("stats.alliances.messages")}</span>
          <strong>{alliances.messages}</strong>
          <small />
        </li>
        <li>
          <span>{t("stats.alliances.reported")}</span>
          <strong>{alliances.reported}</strong>
          <small>{t("stats.alliances.hidden").replace("{n}", String(alliances.hidden))}</small>
        </li>
        <li>
          <span>{t("stats.alliances.voters")}</span>
          <strong>{alliances.voters}</strong>
          <small>{t("stats.alliances.leaders").replace("{n}", String(alliances.leaders))}</small>
        </li>
        <li>
          <span>{t("stats.alliances.wars")}</span>
          <strong>{alliances.wars}</strong>
          <small />
        </li>
      </ul>
    </section>
  );
}
