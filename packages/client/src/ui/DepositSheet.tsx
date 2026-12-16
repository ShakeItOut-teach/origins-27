import { capacity, depositLeft, gatherOffer, onLand, othersTaken } from "@o27/core";
import type { Deposit, PlayerState } from "@o27/core";
import type { Order, TextKey } from "@o27/data";
import { depositBlocked } from "../game/blocked";
import { placeLine } from "../game/coords";
import { landWordKey } from "../game/eventNames";
import { formatAmount, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { EnergyIcon, ResourceIcon } from "./icons";
import { SheetFrame } from "./SheetFrame";

/** Fiche d'un gisement commun : ce qu'il reste, ce que l'on peut en rapporter, un bouton. */
export function DepositSheet(props: {
  readonly state: PlayerState;
  readonly deposit: Deposit;
  readonly lang: Lang;
  readonly onClose: () => void;
  readonly onOrder: (order: Order) => boolean;
}) {
  const { state, deposit, lang, onClose, onOrder } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const offer = gatherOffer(state, deposit, state.now);
  const left = depositLeft(deposit, state.taken, state.now, othersTaken(state, deposit.id));
  const trip = state.expedition;
  const mine = trip !== null && trip.place === deposit.id ? trip : null;
  const room = capacity(state, offer.resource) - state.resources[offer.resource];

  const blocked = depositBlocked(
    state,
    { zone: deposit.zone, mine: mine !== null, left, energy: offer.energy },
    lang,
  );

  return (
    <SheetFrame
      title={t(`deposit.${deposit.kind}.name`)}
      testId="deposit-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      <p className="sheet-role" data-testid="deposit-zone">
        {placeLine(lang, deposit, deposit.zone)}
      </p>
      <div className="costs">
        <span className="cost cost-gain">
          <ResourceIcon id={offer.resource} />+{formatAmount(offer.loot, lang)}
        </span>
        <span className="cost cost-time">{formatDuration(offer.durationMs, lang)}</span>
        <span className={`cost${state.energy < offer.energy ? " is-missing" : ""}`}>
          <EnergyIcon />
          {offer.energy}
        </span>
      </div>
      <p className="sheet-role" data-testid="deposit-left">
        {t("label.left")} : <strong>{formatAmount(left, lang)}</strong> /{" "}
        {formatAmount(deposit.total, lang)} ·{" "}
        {deposit.steady ? t("label.steady") : t("label.shared")}
      </p>
      {(deposit.id.startsWith("v:") || offer.bloomPercent > 0) && (
        <p className="sheet-level" data-testid="deposit-event">
          {deposit.id.startsWith("v:") && <span className="badge">{t("label.eventDeposit")}</span>}
          {offer.bloomPercent > 0 &&
            ` ${t(landWordKey(onLand(state), "label.blooming")).replace("{n}", String(offer.bloomPercent))}`}
        </p>
      )}

      {mine !== null ? (
        <>
          <p className="sheet-building" data-testid="deposit-status">
            {mine.cancelled ? t("state.returning") : t("state.away")} ·{" "}
            {formatDuration(mine.returnsAt - state.now, lang)}
          </p>
          {!mine.cancelled && (
            <button
              type="button"
              className="button button-quiet"
              data-testid="deposit-cancel"
              onClick={() => {
                if (onOrder({ type: "cancelExpedition" })) onClose();
              }}
            >
              {t("action.cancelExpedition")}
            </button>
          )}
        </>
      ) : (
        <>
          {blocked !== null && (
            <p className="sheet-building" data-testid="deposit-status">
              {blocked}
            </p>
          )}
          {blocked === null && room < offer.loot && (
            <p className="sheet-building" data-testid="deposit-warning">
              {t("state.overflow")}
            </p>
          )}
          <button
            type="button"
            className="button"
            disabled={blocked !== null}
            data-testid="deposit-send"
            onClick={() => {
              if (onOrder({ type: "gather", deposit: deposit.id })) onClose();
            }}
          >
            {t("action.gather")}
          </button>
        </>
      )}
    </SheetFrame>
  );
}
