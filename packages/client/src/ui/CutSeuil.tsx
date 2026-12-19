import { migrateOffer, ZONE_COUNT } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, zoneNameKey } from "@o27/data";
import { formatFactor } from "../game/cutText";
import { migrateRefusal, surfaceText } from "../game/move";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";

/**
 * La carte du seuil, en haut de la zone du joueur : ce qu'il y a au-dessus, s'il peut y monter,
 * et le bouton qui ouvre la fiche de la remontée, seul endroit où l'on remonte (prototype v3).
 * Un refus dit ce qui manque (G-38) : la phrase vient du moteur (`migrateRefusal`).
 */
export function CutSeuil(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onRise: () => void;
}) {
  const { state, lang } = props;
  const t = translate.bind(null, lang);
  const offer = migrateOffer(state, state.now);
  if (offer === null) {
    const land = state.zone >= ZONE_COUNT;
    return (
      <div className="cut-card cut-seuil" data-testid="cut-seuil">
        <span className="cut-kicker">
          <LineIcon name={land ? "power" : "rise"} size={20} />
          {t(zoneNameKey(land ? state.zone : ZONE_COUNT))}
        </span>
        <h3>{t(land ? "cut.landTitle" : "cut.goalTitle")}</h3>
        <p>{land ? t("cut.landText") : surfaceText(state, lang)}</p>
      </div>
    );
  }
  const refusal = migrateRefusal(state, lang);
  const name = t(zoneNameKey(offer.zone));
  const rich = formatFactor(BALANCE.ocean.zones[offer.zone]?.richPercent ?? 100, lang);
  return (
    <div className="cut-card cut-seuil" data-testid="cut-seuil">
      <span className="cut-kicker">
        <LineIcon name="rise" size={20} />
        {t("cut.above").replace("{z}", name)}
      </span>
      <h3>{t("cut.aboveTitle").replace("{z}", name)}</h3>
      <p>{refusal ?? t("cut.aboveOpen").replace("{r}", rich)}</p>
      <button
        type="button"
        className={refusal === null ? "button" : "button button-quiet"}
        data-testid="cut-rise"
        onClick={props.onRise}
      >
        <LineIcon name="rise" size={20} />
        {t(refusal === null ? "cut.aboveGo" : "cut.aboveSee")}
      </button>
    </div>
  );
}
