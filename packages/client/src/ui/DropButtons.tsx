import type { TextKey } from "@o27/data";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LensGlyphButton } from "./LensGlyphButton";
import "./DropButtons.css";

/**
 * Les boutons gravés de la goutte, sans texte (ADR 0090) : l'océan, et dessous la récolte auto,
 * une coche au coin quand elle est en marche. Tous deux à droite : à gauche, la colonne des
 * repères les cachait.
 */
export function DropButtons(props: {
  readonly lang: Lang;
  /** La récolte auto, en marche ou non ; `null` tant qu'elle n'existe pas (son palier). */
  readonly autoHarvest: boolean | null;
  readonly showWorld: boolean;
  readonly onAutoHarvest: (on: boolean) => void;
  readonly onWorld: () => void;
}) {
  const t = (key: TextKey): string => translate(props.lang, key);
  const auto = props.autoHarvest;
  return (
    <>
      {auto !== null && (
        <LensGlyphButton
          glyph="autoHarvest"
          name={t("label.autoHarvest")}
          voice={t("map.autoHarvestState").replace("{state}", t(auto ? "state.on" : "state.off"))}
          className="lens-pill-right drop-buttons-auto"
          pressed={auto}
          mark={auto ? t("map.onMark") : undefined}
          testId="auto-harvest"
          onClick={() => {
            props.onAutoHarvest(!auto);
          }}
        />
      )}
      {props.showWorld && (
        <LensGlyphButton
          glyph="world"
          name={t("action.world")}
          className="lens-pill-right"
          testId="world-open"
          onClick={props.onWorld}
        />
      )}
    </>
  );
}
