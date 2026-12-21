import { zoneFacts } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { zoneNameKey } from "@o27/data";
import type { CutMoment } from "../game/cutMemory";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { cutCellLook } from "../game/cutCell";
import { CutFacts } from "./CutFacts";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { LineIcon } from "./LineIcon";
import "./CutMomentCard.css";

/**
 * Un moment de la carte mis en scène comme une récompense (prototype v3) : la remontée dans une
 * nouvelle zone (son nom, sa richesse et sa garde en icônes et chiffres, ADR 0143), ou l'océan qui
 * s'ouvre au-dessus de la goutte.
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
          <GlyphClose label={t("action.close")} onClose={props.onClose} />
          {ascent ? (
            <p className="cut-moment-kicker">
              <LineIcon name="rise" />
              <span className="voice-only">{t("cut.ascent")}</span>
            </p>
          ) : (
            <p className="cut-moment-kicker">{t("cut.ocean")}</p>
          )}
          <div className="cut-moment-cell" aria-hidden="true">
            <span className="cut-cell" style={cutCellLook(state)} />
          </div>
          <h2 id={titleId}>{t(ascent ? zoneNameKey(state.zone) : "cut.oceanTitle")}</h2>
          {ascent ? (
            <div id={textId}>
              <CutFacts
                lang={lang}
                rich={zoneFacts(state.zone).richPercent}
                guard={zoneFacts(state.zone).guardPercent}
                className="cut-moment-facts"
              />
            </div>
          ) : (
            <p id={textId}>{t("cut.oceanText")}</p>
          )}
          <div className="cut-moment-actions">
            <button
              type="button"
              className="glyph-button cut-round is-go"
              aria-label={t("cut.ascentStay")}
              data-testid="cut-moment-go"
              onClick={props.onClose}
            >
              <LineIcon name="map" />
            </button>
            <button
              type="button"
              className="glyph-button cut-round"
              aria-label={t("cut.ascentCell")}
              onClick={props.onHome}
            >
              <LineIcon name="slide" />
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}
