/**
 * Le jour de la saison, en haut de l'écran ; le dernier jour, l'heure exacte de la fermeture et le
 * temps qui reste (R-139, tâche A5 ; spécification fin de saison, partie 4).
 */
import { seasonDay } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { SEASON_DAYS } from "@o27/data";
import { closingCountdown } from "../game/season-close";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import "./SeasonDay.css";

export function SeasonDay({ state, lang }: { readonly state: PlayerState; readonly lang: Lang }) {
  const countdown = closingCountdown(state, lang);
  return (
    <>
      <p className="season-day" data-testid="season-day">
        {translate(lang, "label.day").replace(
          "{n}",
          String(Math.min(SEASON_DAYS, seasonDay(state, state.now))),
        )}
        {/* Dans une boîte flexible, l'espace du début serait mangé : on le rend insécable. */}
        <small>
          {" / "}
          {SEASON_DAYS}
        </small>
      </p>
      {countdown !== null && (
        <p className="season-countdown" data-testid="season-countdown" role="status">
          {countdown}
        </p>
      )}
    </>
  );
}
