import type { PlayerState } from "@o27/core";
import type { OrganelleId, TextKey } from "@o27/data";
import { noteGesture } from "../game/gestures";
import { nextStep } from "../game/slideSteps";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import type { OrganelleGlyph } from "./OrganelleGlyph";
import "./NextStep.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Ouvre la fiche de l'organite : c'est là, et seulement là, qu'on le bâtit (ADR 0134). */
  readonly onOpen: (id: OrganelleId) => void;
  /** Le pictogramme, passé par la Cellule (chargée à la demande, la carte n'importe rien du premier écran). */
  readonly Glyph: typeof OrganelleGlyph;
}

/**
 * Le prochain pas (ADR 0134, 0140) : une seule carte sous la lame, bordée du dégradé signature, qui
 * nomme l'organite utile à bâtir ou à monter maintenant. Elle ne fait rien elle-même : elle ouvre la fiche, où sont le coût et le
 * bouton. Rien de possible : elle n'est pas là.
 */
export function NextStep({ state, lang, onOpen, Glyph }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const step = nextStep(state);
  if (step === null) return null;
  const name = t(`organelle.${step.id}.name`);
  const what = step.build
    ? t("slide.next.build").replace("{o}", name)
    : t("slide.next.upgrade").replace("{o}", name).replace("{n}", String(step.toLevel));
  return (
    <button
      type="button"
      className="button button-quiet next-step"
      data-testid="next-step"
      onClick={() => {
        noteGesture("nextStep");
        onOpen(step.id);
      }}
    >
      <span className="next-step-figure" aria-hidden="true">
        <Glyph id={step.id} />
      </span>
      <span className="next-step-text">
        <span className="next-step-kicker">{t("slide.next")}</span>
        <span className="next-step-what">{what}</span>
      </span>
      <LineIcon name="next" className="next-step-go" />
    </button>
  );
}
