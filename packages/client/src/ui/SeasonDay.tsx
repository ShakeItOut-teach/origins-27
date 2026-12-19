/**
 * La première ligne de l'en-tête (ADR 0138) : « ABYSSES · JOUR 21 », la zone une fois l'océan
 * ouvert, puis le jour de la saison ; le dernier jour, l'heure exacte de la fermeture et le temps
 * qui reste (R-139, tâche A5 ; spécification fin de saison, partie 4).
 */
import { seasonDay } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { SEASON_DAYS, zoneNameKey } from "@o27/data";
import { closingCountdown } from "../game/season-close";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import "./SeasonDay.css";

export function SeasonDay({ state, lang }: { readonly state: PlayerState; readonly lang: Lang }) {
  const countdown = closingCountdown(state, lang);
  const day = String(Math.min(SEASON_DAYS, seasonDay(state, state.now)));
  const zone = isVisible("worldMap", state.tier) ? translate(lang, zoneNameKey(state.zone)) : null;
  return (
    <>
      <p className="season-day" data-testid="season-day">
        {zone !== null && <span className="season-zone">{zone}</span>}
        {zone !== null && <span aria-hidden="true">·</span>}
        <span>{translate(lang, "label.day").replace("{n}", day)}</span>
      </p>
      {countdown !== null && (
        <p className="season-countdown" data-testid="season-countdown">
          {countdown}
        </p>
      )}
    </>
  );
}
