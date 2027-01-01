import { useEffect } from "react";
import type { CSSProperties } from "react";
import { keepGuideInside } from "../game/guideRoom";
import type { Swim } from "../game/tutorialGuide";
import "./TutorialGuideShape.css";
import "./TutorialGuideArt.css";

type SwimStyle = CSSProperties & Readonly<Partial<Record<"--tuto-guide-turn", string>>>;

function swimStyle(swim: Swim<Element>): SwimStyle {
  const place = { left: swim.x, top: swim.y, transform: swim.transform };
  return swim.turn === "" ? place : { ...place, "--tuto-guide-turn": swim.turn };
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
  useEffect(keepGuideInside, []);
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
