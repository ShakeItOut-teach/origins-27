import { rivalName } from "@o27/core";
import type { PlayerState, Report } from "@o27/core";
import type { Order, OrganelleId, TextKey } from "@o27/data";
import { noteGesture } from "../game/gestures";
import { againChoiceKept, againRefusal, foeOf, missingForce } from "../game/journal";
import { translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { EnergyIcon } from "./icons";
import { LineIcon } from "./LineIcon";

export interface StoryActions {
  readonly onOrder?: ((order: Order) => boolean) | undefined;
  readonly onOpenOrganelle?: ((id: OrganelleId) => void) | undefined;
  /** Ne garder que les rapports avec ce rival (QV-05). */
  readonly onFoe?: ((foe: string) => void) | undefined;
}

interface Props extends StoryActions {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly report: Report;
  /** Ferme le récit : chaque geste qui mène ailleurs le ferme d'abord. */
  readonly onClose: () => void;
}

/**
 * Ce qu'on peut faire après un récit (lot 2 du confort de jeu, ADR 0082) : refaire le même
 * envoi, se renforcer quand il manquait de la force, ne voir que ce rival. Un refus dit pourquoi.
 * Ce qui manquait, la clé du récit le dit déjà, en une seule tournure (ADR 0144).
 */
export function StoryNext({ state, lang, report, onClose, ...actions }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const missing = missingForce(report);
  const again = againChoiceKept(state, report, actions.onOrder !== undefined);
  const foe = foeOf(report);
  const { onOrder, onOpenOrganelle, onFoe } = actions;
  return (
    <div className="story-next">
      {again !== null && again.refusal !== null && (
        <p className="story-refusal" data-testid="journal-again-refusal">
          {againRefusal(state, report, again.refusal, lang)}
        </p>
      )}
      {again !== null && again.order !== null && onOrder !== undefined && (
        <button
          type="button"
          className="button"
          data-testid="journal-again"
          onClick={() => {
            if (onOrder(again.order)) {
              noteGesture("again");
              onClose();
            }
          }}
        >
          <LineIcon name="again" size={20} />
          {t("reports.again")}
          <span className="cost" data-testid="journal-again-energy">
            <EnergyIcon />
            {again.energy}
          </span>
        </button>
      )}
      {missing !== null && onOpenOrganelle !== undefined && (
        <button
          type="button"
          className="button button-quiet"
          data-testid="journal-loss-fix"
          onClick={() => {
            noteGesture("lossFix");
            onClose();
            onOpenOrganelle("nursery");
          }}
        >
          {t("reports.missingGo")}
        </button>
      )}
      {foe !== null && onFoe !== undefined && (
        <button
          type="button"
          className="link-button"
          data-testid="journal-foe"
          onClick={() => {
            onClose();
            onFoe(foe);
          }}
        >
          {fillText(t("reports.foeOnly"), { name: rivalName(state, foe) || t("reports.someone") })}
        </button>
      )}
    </div>
  );
}
