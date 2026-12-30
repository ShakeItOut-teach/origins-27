import type { PlayerState, Report } from "@o27/core";
import type { Order, OrganelleId, TextKey } from "@o27/data";
import { formatEnergy } from "../game/energyText";
import { noteGesture } from "../game/gestures";
import { againChoiceKept, againRefusal, foeOf, missingForce } from "../game/journal";
import { foeOnlyText } from "../game/reportText";
import type { RevengeOffer } from "../game/revenge";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { EnergyIcon } from "./icons";
import { LineIcon } from "./LineIcon";
import { RaiderWarning } from "./RaiderWarning";
import { RevengeGo } from "./RevengeGo";

export interface StoryActions {
  readonly onOrder?: ((order: Order) => boolean) | undefined;
  readonly onOpenOrganelle?: ((id: OrganelleId) => void) | undefined;
  /** Ne garder que les rapports avec ce rival (QV-05). */
  readonly onFoe?: ((report: Report) => void) | undefined;
}

interface Props extends StoryActions {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly report: Report;
  readonly revenge?: RevengeOffer | null;
  readonly onClose: () => void;
}

export function StoryNext({ state, lang, report, revenge = null, onClose, ...actions }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const missing = missingForce(report);
  const again = againChoiceKept(state, report, actions.onOrder !== undefined);
  const { onOrder, onOpenOrganelle, onFoe } = actions;
  return (
    <div className="story-next" data-testid="story-next">
      {again !== null && again.refusal !== null && (
        <p className="story-refusal" data-testid="journal-again-refusal">
          {againRefusal(state, report, again.refusal, lang)}
        </p>
      )}
      {revenge !== null && <RevengeGo {...{ lang, onClose }} offer={revenge} />}
      {again?.order?.type === "sendRaid" && (
        <RaiderWarning {...{ lang, tier: state.tier, rival: again.order.rival }} />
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
            {formatEnergy(again.energy, lang)}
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
      {foeOf(report) !== null && onFoe !== undefined && (
        <button
          type="button"
          className="link-button"
          data-testid="journal-foe"
          onClick={() => {
            onClose();
            onFoe(report);
          }}
        >
          {foeOnlyText(lang, state, report)}
        </button>
      )}
    </div>
  );
}
