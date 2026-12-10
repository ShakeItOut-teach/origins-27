/**
 * Le jour de la saison, en haut de l'écran ; le dernier jour, l'heure exacte de la fermeture et le
 * temps qui reste (R-139, tâche A5 ; spécification fin de saison, partie 4). Le mot « Jour » est
 * devenu le soleil gravé (ADR 0089) : il reste dit aux lecteurs d'écran.
 */
import { seasonDay } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { SEASON_DAYS } from "@o27/data";
import { closingCountdown } from "../game/season-close";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { ScreenGlyph } from "./ScreenGlyph";
import "./SeasonDay.css";

export function SeasonDay({ state, lang }: { readonly state: PlayerState; readonly lang: Lang }) {
  const countdown = closingCountdown(state, lang);
  const day = String(Math.min(SEASON_DAYS, seasonDay(state, state.now)));
  return (
    <>
      <p className="season-day" data-testid="season-day">
        <ScreenGlyph id="day" />
        <span className="season-day-said">{translate(lang, "label.day").replace("{n}", day)}</span>
        <span aria-hidden="true">{day}</span>
        <small>{translate(lang, "label.dayTotal").replace("{n}", String(SEASON_DAYS))}</small>
      </p>
      {countdown !== null && (
        <p className="season-countdown" data-testid="season-countdown">
          {countdown}
        </p>
      )}
    </>
  );
}
