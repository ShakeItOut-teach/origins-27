import type { PlayerState } from "@o27/core";
import { BALANCE, zoneNameKey } from "@o27/data";
import type { CutMoment } from "../game/cutMemory";
import { formatFactor } from "../game/cutText";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { cellGravureUrl, cellStage } from "../game/cellGravure";
import { Dialog } from "./Dialog";
import "./CutMomentCard.css";

/**
 * Un moment de la carte mis en scène comme une récompense (prototype v3) : la remontée dans une
 * nouvelle zone (son nom, sa richesse et sa garde), ou l'océan qui s'ouvre au-dessus de la goutte.
 * La coupe a déjà fait le chemin derrière la carte ; elle se ferme sur la zone ou sur la cellule.
 */
export function CutMomentCard(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly moment: Exclude<CutMoment, null>;
  readonly onClose: () => void;
  readonly onHome: () => void;
}) {
  const { state, lang, moment } = props;
  const t = translate.bind(null, lang);
  const water = BALANCE.ocean.zones[state.zone];
  const ascent = moment.type === "ascent";
  return (
    <Dialog
      veilClassName="veil cut-moment-veil"
      className="cut-moment"
      testId="cut-moment"
      close={{ label: t("action.close"), onClose: props.onClose }}
      described
    >
      {(titleId, textId) => (
        <>
          <p className="cut-moment-kicker">{t(ascent ? "cut.ascent" : "cut.ocean")}</p>
          <div className="cut-moment-cell" aria-hidden="true">
            <img src={cellGravureUrl(cellStage(state.zone))} alt="" draggable={false} />
          </div>
          <h2 id={titleId}>{t(ascent ? zoneNameKey(state.zone) : "cut.oceanTitle")}</h2>
          <p id={textId}>{t(ascent ? "cut.ascentText" : "cut.oceanText")}</p>
          {ascent && water !== undefined && (
            <p className="cut-moment-facts">
              <span>
                {t("cut.ascentRich").replace("{r}", formatFactor(water.richPercent, lang))}
              </span>
              <span>
                {t("cut.ascentGuard").replace("{g}", formatFactor(water.guardPercent, lang))}
              </span>
            </p>
          )}
          <div className="cut-moment-actions">
            <button
              type="button"
              className="button"
              data-testid="cut-moment-go"
              onClick={props.onClose}
            >
              {t("cut.ascentStay")}
            </button>
            <button type="button" className="button button-quiet" onClick={props.onHome}>
              {t("cut.ascentCell")}
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}
