import type { DescentOffer } from "@o27/core";
import { zoneNameKey } from "@o27/data";
import type { TextKey } from "@o27/data";
import { useTakeFocus } from "../game/geneTakeFocus";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ZoneCost } from "./ZoneCost";
import "../theme/buttons.css";
import "./DescentPart.css";

export function DescentPart(props: {
  readonly lang: Lang;
  readonly offer: DescentOffer;
  readonly refusal: TextKey | null;
  readonly isLost: boolean;
  readonly isLeaving: boolean;
  readonly onAsk: (isAsked: boolean) => void;
  readonly onGo: () => void;
}) {
  const { lang, offer, refusal, isLeaving, onAsk, onGo } = props;
  const told = refusal ?? (props.isLost ? "state.descendLost" : null);
  const t = (key: TextKey): string =>
    fillText(translate(lang, key), { zone: translate(lang, zoneNameKey(offer.zone)) });
  const buttons = useTakeFocus(isLeaving ? "sure" : "take");
  if (isLeaving) {
    return (
      <div className="descent" role="group" aria-label={t("action.descend")}>
        <p className="sheet-role" role="status">
          {t("label.descendSure")}
        </p>
        <ZoneCost cost={offer.riseCost} lang={lang} />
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
        <button
          type="button"
          className="button button-danger"
          data-testid="descend-confirm"
          onClick={onGo}
        >
          {t("action.descend")}
        </button>
      </div>
    );
  }
  return (
    <div className="descent is-below">
      {told === null && <p className="sheet-role">{t("label.descendText")}</p>}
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
        <p className="sheet-building" role="status" data-testid="descend-status">
          {t(told)}
        </p>
      )}
    </div>
  );
}
