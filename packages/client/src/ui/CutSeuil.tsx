import { migrateOffer, ZONE_COUNT } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, zoneNameKey } from "@o27/data";
import { migrateRefusal, surfaceText } from "../game/move";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { CutFacts } from "./CutFacts";
import { LineIcon } from "./LineIcon";

/**
 * La carte du seuil, en haut de la zone du joueur : la zone au-dessus, sa richesse et sa garde en
 * icônes et chiffres (ADR 0143), et le bouton rond qui ouvre la fiche de la remontée, seul endroit
 * où l'on remonte (prototype v3). Un refus dit ce qui manque, en mots (G-38) : la phrase vient du
 * moteur (`migrateRefusal`).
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
  const water = BALANCE.ocean.zones[offer.zone];
  return (
    <div className="cut-card cut-seuil is-icons" data-testid="cut-seuil">
      <div className="cut-seuil-head">
        <h3>
          <LineIcon name="rise" size={20} />
          <span className="cut-say">{t("cut.icon.rise")}</span>
          {t(zoneNameKey(offer.zone))}
        </h3>
        <button
          type="button"
          className={`glyph-button cut-round${refusal === null ? " is-go" : ""}`}
          aria-label={t(refusal === null ? "cut.aboveGo" : "cut.aboveSee")}
          data-testid="cut-rise"
          onClick={props.onRise}
        >
          <LineIcon name="rise" />
        </button>
      </div>
      <CutFacts lang={lang} rich={water?.richPercent ?? 100} guard={water?.guardPercent ?? 100} />
      {refusal !== null && <p>{refusal}</p>}
    </div>
  );
}
