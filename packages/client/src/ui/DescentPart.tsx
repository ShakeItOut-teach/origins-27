import type { DescentOffer, PlayerState } from "@o27/core";
import { zoneNameKey } from "@o27/data";
import type { TextKey } from "@o27/data";
import { useTakeFocus } from "../game/geneTakeFocus";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { useSettled } from "../game/useSettled";
import { CostLine } from "./CostLine";
import "../theme/buttons.css";
import "./MigrateSheet.css";

export function DescentPart(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly offer: DescentOffer;
  readonly refusal: TextKey | null;
  readonly isLost: boolean;
  readonly isLeaving: boolean;
  readonly isMoved: boolean;
  readonly onAsk: (isAsked: boolean) => void;
  readonly onGo: () => void;
}) {
  const { state, lang, offer, refusal, isLeaving, onAsk, onGo } = props;
  const told = refusal ?? (props.isLost ? "state.descendLost" : null);
  const t = (key: TextKey): string => translate(lang, key);
  const step = isLeaving ? "sure" : "take";
  const buttons = useTakeFocus(step);
  const isReady = useSettled(step);
  if (isLeaving) {
    return (
      <div className="zone-way is-leaving" role="group" aria-label={t("action.descend")}>
        <p className="sheet-role" role="status">
          {fillText(t("label.descendText"), { zone: t(zoneNameKey(offer.zone)) })}{" "}
          {props.isMoved && `${t("label.descendPlace")} `}
          {t("label.descendSure")}
        </p>
        <CostLine state={state} cost={offer.riseCost} lang={lang} />
        <button
          type="button"
          className="button button-danger"
          data-testid="descend-confirm"
          onClick={() => {
            if (isReady()) onGo();
          }}
        >
          {t("action.descend")}
        </button>
        <button
          ref={buttons.sure}
          type="button"
          className="button"
          data-testid="descend-stay"
          onClick={() => {
            onAsk(false);
          }}
        >
          {t("action.descendStay")}
        </button>
      </div>
    );
  }
  return (
    <div className="zone-way">
      <button
        ref={buttons.take}
        type="button"
        className="button button-quiet"
        disabled={refusal !== null}
        data-testid="descend"
        onClick={() => {
          onAsk(true);
        }}
      >
        {t("action.descend")}
      </button>
      {told !== null && (
        <p className="zone-why" role="status" data-testid="descend-status">
          {t(told)}
        </p>
      )}
    </div>
  );
}
