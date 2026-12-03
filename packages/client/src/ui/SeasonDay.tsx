/** Le jour de la saison, en haut de l'écran. */
import { seasonDay } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { SEASON_DAYS } from "@o27/data";
import { translate } from "../game/text";
import type { Lang } from "../game/text";

export function SeasonDay({ state, lang }: { readonly state: PlayerState; readonly lang: Lang }) {
  return (
    <p className="season-day" data-testid="season-day">
      {translate(lang, "label.day").replace(
        "{n}",
        String(Math.min(SEASON_DAYS, seasonDay(state, state.now))),
      )}
      <small>{translate(lang, "label.dayTotal").replace("{n}", String(SEASON_DAYS))}</small>
    </p>
  );
}
