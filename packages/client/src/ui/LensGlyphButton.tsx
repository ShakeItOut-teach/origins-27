import type { Ref } from "react";
import { MAP_GLYPHS, mapGlyphName } from "../game/glyphsMap";
import type { MapGlyph } from "../game/glyphsMap";
import { Glyph } from "./Glyph";
import { useNameBubble } from "./NameBubble";
import "./LensGlyphButton.css";

/**
 * Un bouton de la goutte ou de l'océan, sans texte (ADR 0090) : une case carrée avec son icône
 * gravée, une petite marque au coin s'il y a un nombre ou un état à lire (« 17 », « 4/4 », une
 * coche).
 * Son nom est dit aux lecteurs d'écran (`voice`, avec le nombre ou l'état) et montré par un
 * appui long (`name`).
 */
export function LensGlyphButton(props: {
  readonly glyph: MapGlyph;
  readonly name: string;
  readonly voice?: string;
  readonly className?: string;
  readonly testId: string;
  readonly onClick: () => void;
  readonly mark?: string | undefined;
  readonly pressed?: boolean;
  readonly expanded?: boolean;
  readonly buttonRef?: Ref<HTMLButtonElement>;
}) {
  const { bind, bubble } = useNameBubble();
  const on = props.pressed === true ? " is-on" : "";
  return (
    <>
      <button
        ref={props.buttonRef}
        type="button"
        className={`lens-pill lens-glyph${on} ${props.className ?? ""}`}
        aria-label={props.voice ?? props.name}
        aria-pressed={props.pressed}
        aria-expanded={props.expanded}
        data-testid={props.testId}
        onClick={props.onClick}
        {...bind(props.name)}
      >
        <span className="lens-glyph-art">
          <Glyph name={mapGlyphName(props.glyph)} layers={MAP_GLYPHS[props.glyph]} />
        </span>
        {props.mark !== undefined && (
          <span className="lens-glyph-mark" aria-hidden="true" data-testid={`${props.testId}-mark`}>
            {props.mark}
          </span>
        )}
      </button>
      {bubble}
    </>
  );
}
