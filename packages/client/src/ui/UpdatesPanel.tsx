import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { updateDays } from "../game/updates";
import "./UpdatesPanel.css";

/** L'entrée « Nouveautés » du menu de « Ma partie » : son ouverture est comptée (règle C-17). */
export function UpdatesEntry({
  lang,
  onOpen,
}: {
  readonly lang: Lang;
  readonly onOpen: (panel: "updates") => void;
}) {
  return (
    <button
      type="button"
      className="menu-entry"
      data-testid="menu-updates"
      onClick={() => {
        noteGesture("updatesOpen");
        onOpen("updates");
      }}
    >
      {translate(lang, "menu.updates")} <span aria-hidden="true">→</span>
    </button>
  );
}

/**
 * La page « Nouveautés » de « Ma partie » (ADR 0100, point 8) : ce qui est arrivé dans le jeu,
 * jour par jour, en lignes séparées d'un filet (charte G-49). Seulement ce que le joueur a
 * débloqué (règle F-03).
 */
export function UpdatesPanel({ lang, tier }: { readonly lang: Lang; readonly tier: number }) {
  return (
    <div className="updates" data-testid="updates">
      {updateDays(lang, tier).map((day) => (
        <section key={day.date} className="updates-day">
          <h3 className="updates-date">
            <time dateTime={day.date}>{day.label}</time>
          </h3>
          <ul className="updates-list">
            {day.ids.map((id) => (
              <li key={id}>{translate(lang, `update.${id}`)}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
