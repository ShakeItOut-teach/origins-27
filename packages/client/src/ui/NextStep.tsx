import type { OrganelleId } from "@o27/data";
import { nextStepFact } from "../game/cellFacts";
import { noteGesture } from "../game/gestures";
import { gravureUrl } from "../game/slideGravure";
import type { NextStep as Step } from "../game/slideSteps";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import "./SignatureRing.css";
import "./NextStep.css";

interface Props {
  /** Le prochain pas, calculé une fois par la Cellule pour la lame et pour la carte (F-16). */
  readonly step: Step | null;
  readonly lang: Lang;
  /** Ouvre la fiche de l'organite : c'est là, et seulement là, qu'on le bâtit (ADR 0134). */
  readonly onOpen: (id: OrganelleId) => void;
  readonly isHidden?: boolean;
}

export function NextStep({ step, lang, onOpen, isHidden = false }: Props) {
  if (step === null) return null;
  const fact = nextStepFact(lang, step);
  return (
    <button
      type="button"
      className={`button button-quiet next-step signature-ring${isHidden ? " is-out" : ""}`}
      aria-label={fact.label}
      data-testid="next-step"
      onClick={() => {
        noteGesture("nextStep");
        onOpen(step.id);
      }}
    >
      <img className="next-step-figure" src={gravureUrl(step.id)} alt="" draggable={false} />
      <FactView fact={fact} />
    </button>
  );
}
