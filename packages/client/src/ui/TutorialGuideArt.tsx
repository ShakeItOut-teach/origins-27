import type { CSSProperties } from "react";
import type { Swim } from "../game/tutorialGuide";
import "./TutorialGuideArt.css";

type SwimStyle = CSSProperties & Readonly<Partial<Record<"--tuto-swim-ink", string>>>;

/** Sa place, et l'encre qu'il avait au repos quand l'élément en donne une. */
function swimStyle(swim: Swim<Element>): SwimStyle {
  const place = { left: swim.x, top: swim.y };
  return swim.ink === "" ? place : { ...place, "--tuto-swim-ink": swim.ink };
}

interface Props {
  readonly shown: readonly Swim<Element>[];
  /** La nage `id` est finie. */
  readonly onEnd: (id: number) => void;
}

/**
 * Le dessin du guide du tuto (ADR 0137) : ses styles posent la bactérie sur l'élément montré ; ses
 * nages la font filer avec trois bulles. Chargé à la demande par `ui/TutorialGuide.tsx` (règle F-15).
 */
export function TutorialGuideArt({ shown, onEnd }: Props) {
  return shown.map((swim) => (
    <span
      key={swim.id}
      className="tuto-swim"
      style={swimStyle(swim)}
      aria-hidden="true"
      data-testid="tuto-swim"
    >
      <span
        className="tuto-swim-cell"
        onAnimationEnd={() => {
          onEnd(swim.id);
        }}
      />
      <span className="tuto-swim-bubble" />
      <span className="tuto-swim-bubble" />
      <span className="tuto-swim-bubble" />
    </span>
  ));
}
