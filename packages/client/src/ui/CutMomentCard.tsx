import { zoneFacts } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { zoneNameKey } from "@o27/data";
import type { MapMoment } from "../game/mapMemory";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { ownLook } from "../game/playerLook";
import { CutFacts } from "./CutFacts";
import { Dialog } from "./Dialog";
import { GlyphClose } from "./GlyphClose";
import { LineIcon } from "./LineIcon";
import { PlayerFace } from "./PlayerFace";
import "./CutMomentCard.css";

export function CutMomentCard(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly moment: Exclude<MapMoment, null>;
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
            <span className="map-home-face">
              <PlayerFace look={ownLook(state)} size="big" />
            </span>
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
