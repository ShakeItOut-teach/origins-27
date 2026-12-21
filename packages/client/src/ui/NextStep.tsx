import type { OrganelleId } from "@o27/data";
import { nextStepFact } from "../game/cellFacts";
import { noteGesture } from "../game/gestures";
import type { NextStep as Step } from "../game/slideSteps";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { LineIcon } from "./LineIcon";
import type { OrganelleGlyph } from "./OrganelleGlyph";
import "./SignatureRing.css";
import "./NextStep.css";

interface Props {
  /** Le prochain pas, calculé une fois par la Cellule pour la lame et pour la carte (F-16). */
  readonly step: Step | null;
  readonly lang: Lang;
  /** Ouvre la fiche de l'organite : c'est là, et seulement là, qu'on le bâtit (ADR 0134). */
  readonly onOpen: (id: OrganelleId) => void;
  /** Le pictogramme, passé par la Cellule (chargée à la demande, la carte n'importe rien du premier écran). */
  readonly Glyph: typeof OrganelleGlyph;
}

/**
 * Le prochain pas (ADR 0134, 0140), en icônes (G-60) : une seule carte sous la lame, bordée du
 * dégradé signature, qui montre l'organite utile à bâtir ou à monter maintenant, l'icône de ce qu'on
 * y fera et le niveau visé ; la phrase d'avant est dite aux lecteurs d'écran. Elle ne fait rien
 * elle-même : elle ouvre la fiche, où sont le coût et le bouton. Rien de possible : elle n'est pas là.
 */
export function NextStep({ step, lang, onOpen, Glyph }: Props) {
  if (step === null) return null;
  const fact = nextStepFact(lang, step);
  return (
    <button
      type="button"
      className="button button-quiet next-step signature-ring"
      aria-label={fact.label}
      data-testid="next-step"
      onClick={() => {
        noteGesture("nextStep");
        onOpen(step.id);
      }}
    >
      <span className="next-step-figure" aria-hidden="true">
        <Glyph id={step.id} />
      </span>
      <FactView fact={fact} className="next-step-what" />
      <LineIcon name="next" className="next-step-go" />
    </button>
  );
}
