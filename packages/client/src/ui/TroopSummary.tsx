import { netRate } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { troopsAlive, upkeepPerHour } from "../game/centrosome";
import { fillText } from "../game/researchTree";
import { formatCount, formatPerHour, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
}

/**
 * En tête du Centrosome, deux compteurs : les cellules filles qu'on a (à la maison et en sortie),
 * et le sucre qu'elles mangent par heure. Si elles mangent plus que la production, il le dit en
 * garance, avec des mots.
 */
export function TroopSummary({ state, lang }: Props) {
  // Le moteur compte la crise de saison dans le gain net : on lit sa réponse (règle F-01).
  const starving = netRate(state, "sugar") < 0;
  const perHour = fillText(translate(lang, "centro.perHour"), {
    n: formatPerHour(upkeepPerHour(state), lang),
  });
  return (
    <>
      <div className="troops-summary">
        <p className="troops-counter">
          <strong data-testid="troops-count">{formatCount(troopsAlive(state), lang)}</strong>
          <small>{translate(lang, "label.troops")}</small>
        </p>
        <p className={`troops-counter${starving ? " is-starving" : ""}`} data-testid="upkeep">
          <strong>
            <ResourceIcon id="sugar" />
            {perHour}
          </strong>
          <small>{translate(lang, "label.upkeep")}</small>
        </p>
      </div>
      {starving && (
        <p className="troops-starving" data-testid="starving">
          {translate(lang, "state.starving")}
        </p>
      )}
    </>
  );
}
