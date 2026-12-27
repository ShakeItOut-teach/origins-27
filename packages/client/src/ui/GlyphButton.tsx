import type { ReactNode, Ref } from "react";
import { useNameBubble } from "./NameBubble";

export function GlyphButton(props: {
  readonly name: string;
  readonly voice?: string;
  readonly className: string;
  readonly testId: string;
  readonly pressed?: boolean;
  readonly ref?: Ref<HTMLButtonElement>;
  readonly onClick: () => void;
  readonly children: ReactNode;
}) {
  const { bind, bubble } = useNameBubble();
  return (
    <>
      <button
        ref={props.ref}
        type="button"
        className={`glyph-button ${props.className}`}
        aria-label={props.voice ?? props.name}
        aria-pressed={props.pressed}
        data-testid={props.testId}
        onClick={props.onClick}
        {...bind(props.name)}
      >
        {props.children}
      </button>
      {bubble}
    </>
  );
}
