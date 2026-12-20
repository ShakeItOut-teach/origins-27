/**
 * La première ligne de l'en-tête (ADR 0138) : le nom de la zone une fois l'océan ouvert, puis le
 * jour de la saison en icône et en chiffre (G-60) : le soleil et « 21 », « Jour 21 » dit aux
 * lecteurs d'écran. Le dernier jour, l'heure exacte de la fermeture et le temps qui reste (R-139,
 * tâche A5 ; spécification fin de saison, partie 4).
 */
import { seasonDay } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { SEASON_DAYS, zoneNameKey } from "@o27/data";
import { fillText } from "../game/researchTree";
import { closingCountdown } from "../game/season-close";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { LineIcon } from "./LineIcon";
import "./SeasonDay.css";

export function SeasonDay({ state, lang }: { readonly state: PlayerState; readonly lang: Lang }) {
  const countdown = closingCountdown(state, lang);
  const day = String(Math.min(SEASON_DAYS, seasonDay(state, state.now)));
  const zone = isVisible("worldMap", state.tier) ? translate(lang, zoneNameKey(state.zone)) : null;
  return (
    <>
      <p className="season-day" data-testid="season-day">
        {/* La zone se coupe la première, quand les boutons de droite prennent la place. */}
        {zone !== null && <span className="season-zone">{zone}</span>}
        <span
          className="season-date"
          role="img"
          aria-label={fillText(translate(lang, "label.day"), { n: day })}
        >
          <LineIcon name="day" size={20} />
          {day}
        </span>
      </p>
      {countdown !== null && (
        <p className="season-countdown" data-testid="season-countdown">
          {countdown}
        </p>
      )}
    </>
  );
}
