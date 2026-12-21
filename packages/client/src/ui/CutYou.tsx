import type { PlayerState } from "@o27/core";
import { cutCellLook } from "../game/cutCell";
import type { ScreenPoint } from "../game/cutLayout";
import { spotStyle } from "../game/cutLayout";
import { menuTrigger } from "../game/nucleusMenu";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useHold } from "../game/useHold";

/**
 * Votre cellule sur la coupe : la cellule en petit, de votre teinte, dans l'anneau du dégradé
 * signature (ce qui est précieux). Un toucher ramène à la lame ; un appui long, le clic
 * droit ou la touche Menu montrent le menu de la carte (G-19 : l'astuce le dit sous la coupe).
 */
export function CutYou(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly spot: ScreenPoint;
  readonly onHome: () => void;
  readonly onMenu: (trigger: HTMLElement) => void;
  /** Le menu de la carte est-il ouvert ? Le bouton le dit à voix haute (F-11). */
  readonly menuShown: boolean;
}) {
  const { state, lang } = props;
  const hold = useHold(props.onMenu);
  const look = { ...spotStyle(props.spot), ...cutCellLook(state) };
  return (
    <button
      type="button"
      className="cut-you-cell"
      style={look}
      aria-label={translate(lang, "label.backToCell")}
      {...menuTrigger(props.onMenu, props.menuShown)}
      data-testid="map-home"
      data-see="being"
      {...hold}
      onClick={props.onHome}
    >
      <span className="cut-you-ring" aria-hidden="true">
        <span className="cut-cell" />
      </span>
    </button>
  );
}
