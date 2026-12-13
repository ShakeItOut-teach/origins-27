import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LensGlyphButton } from "./LensGlyphButton";

/**
 * Le bouton gravé de la goutte, sans texte (ADR 0090) : l'océan, à droite (à gauche, la
 * colonne des repères le cachait). La récolte auto, elle, est écrite sous la goutte (ADR 0097).
 */
export function DropButtons(props: {
  readonly lang: Lang;
  readonly showWorld: boolean;
  readonly onWorld: () => void;
}) {
  if (!props.showWorld) return null;
  return (
    <LensGlyphButton
      glyph="world"
      name={translate(props.lang, "action.world")}
      className="lens-pill-right"
      testId="world-open"
      onClick={props.onWorld}
    />
  );
}
