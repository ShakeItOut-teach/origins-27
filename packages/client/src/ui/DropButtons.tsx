import type { Order } from "@o27/data";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { AutoHarvestButton } from "./AutoHarvestButton";
import { LensGlyphButton } from "./LensGlyphButton";
import "./DropButtons.css";

/**
 * Les boutons gravés de la goutte, sans texte (ADR 0090) : l'océan, et dessous la récolte auto,
 * une coche au coin quand elle est en marche (ADR 0101). Tous deux à droite : à gauche, la
 * colonne des repères les cachait.
 */
export function DropButtons(props: {
  readonly lang: Lang;
  /** La récolte auto, en marche ou non ; `null` tant qu'elle n'existe pas (son palier). */
  readonly autoHarvest: boolean | null;
  readonly showWorld: boolean;
  /** Envoie un ordre ; renvoie vrai s'il a été accepté. */
  readonly onOrder: (order: Order) => boolean;
  /** Recule la vue : vrai montre l'océan. */
  readonly setFar: (far: boolean) => void;
}) {
  return (
    <>
      {props.autoHarvest !== null && (
        <AutoHarvestButton
          lang={props.lang}
          on={props.autoHarvest}
          below={props.showWorld}
          onToggle={(on) => props.onOrder({ type: "setAutoHarvest", on })}
        />
      )}
      {props.showWorld && (
        <LensGlyphButton
          glyph="world"
          name={translate(props.lang, "action.world")}
          className="lens-pill-right"
          testId="world-open"
          onClick={() => {
            props.setFar(true);
          }}
        />
      )}
    </>
  );
}
