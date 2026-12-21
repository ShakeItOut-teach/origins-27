import type { ReactNode } from "react";
import type { ScreenGlyph as Id } from "../game/glyphsScreen";
import { useNameBubble } from "./NameBubble";
import { ScreenGlyph } from "./ScreenGlyph";

/**
 * Un bouton du haut de l'écran, sans texte (ADR 0089) : son icône au trait, son nom dit aux
 * lecteurs d'écran (`voice`, qui peut ajouter un nombre) et montré par un appui long (`name`).
 */
export function GlyphButton(props: {
  readonly glyph: Id;
  readonly name: string;
  readonly voice?: string;
  readonly className: string;
  readonly testId: string;
  readonly onClick: () => void;
  readonly children?: ReactNode;
}) {
  const { bind, bubble } = useNameBubble();
  return (
    <>
      <button
        type="button"
        className={props.className}
        aria-label={props.voice ?? props.name}
        data-testid={props.testId}
        onClick={props.onClick}
        {...bind(props.name)}
      >
        <ScreenGlyph id={props.glyph} />
        {props.children}
      </button>
      {bubble}
    </>
  );
}
