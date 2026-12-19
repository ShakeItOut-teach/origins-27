import type { PlayerState } from "@o27/core";
import type { CSSProperties } from "react";
import { cellGravureUrl, cellPigment, cellStage } from "../game/cellGravure";
import type { CutSpot } from "../game/cutLayout";
import { spotStyle } from "../game/cutLayout";
import { swatchColor } from "../game/pigment";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useHold } from "../game/useHold";

/**
 * Votre cellule sur la coupe : la gravure de son stade, lavée de votre teinte, dans l'anneau du
 * dégradé signature (ce qui est précieux). Un toucher ramène à la lame ; un appui long, le clic
 * droit ou la touche Menu montrent le menu de la carte (G-19 : l'astuce le dit sous la coupe).
 */
export function CutYou(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly spot: CutSpot;
  readonly onHome: () => void;
  readonly onMenu: (trigger: HTMLElement) => void;
}) {
  const { state, lang } = props;
  const hold = useHold(props.onMenu);
  const url = cellGravureUrl(cellStage(state.zone));
  const look = {
    ...spotStyle(props.spot),
    "--cell-gravure": `url(${url})`,
    "--cell-wash": swatchColor(cellPigment(state)),
  } as CSSProperties;
  return (
    <button
      type="button"
      className="cut-you-cell"
      style={look}
      aria-label={translate(lang, "label.backToCell")}
      aria-haspopup="menu"
      aria-keyshortcuts="Shift+F10"
      data-testid="map-home"
      {...hold}
      onClick={props.onHome}
    >
      <span className="cut-you-ring" aria-hidden="true">
        <img className="cut-you-gravure" src={url} alt="" draggable={false} />
        <span className="cut-you-wash" />
      </span>
      <span className="cut-label is-you" aria-hidden="true">
        <i className="cut-dot is-you" />
        {translate(lang, "cut.legend.you")}
      </span>
    </button>
  );
}
