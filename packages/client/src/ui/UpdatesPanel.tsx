import type { Lang } from "../game/text";
import { updateDays, updateText } from "../game/updates";
import "./UpdatesPanel.css";

/**
 * La page « Nouveautés » de « Ma partie » (ADR 0100, point 8) : ce qui est arrivé dans le jeu,
 * jour par jour, en lignes séparées d'un filet (charte G-49). Seulement ce que le joueur a
 * débloqué (règle F-03).
 */
export function UpdatesPanel(props: {
  readonly lang: Lang;
  readonly tier: number;
  readonly troopRank: number;
}) {
  const { lang, tier, troopRank } = props;
  return (
    <div className="updates" data-testid="updates">
      {updateDays(lang, { tier, troopRank }).map((day) => (
        <section key={day.date} className="updates-day">
          <h3 className="updates-date">
            <time dateTime={day.date}>{day.label}</time>
          </h3>
          <ul className="updates-list">
            {day.ids.map((id) => (
              <li key={id}>{updateText(lang, id)}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
