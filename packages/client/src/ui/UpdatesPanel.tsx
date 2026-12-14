import { useEffect } from "react";
import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { updateDays } from "../game/updates";
import "./UpdatesPanel.css";

/**
 * La page « Nouveautés » de « Ma partie » (ADR 0100, point 8) : ce qui est arrivé dans le jeu,
 * jour par jour, en lignes séparées d'un filet (charte G-49). Son ouverture est comptée.
 */
export function UpdatesPanel({ lang }: { readonly lang: Lang }) {
  useEffect(() => {
    noteGesture("updatesOpen");
  }, []);
  return (
    <div className="updates" data-testid="updates">
      {updateDays(lang).map((day) => (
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
