import { capacity, placeOffer } from "@o27/core";
import { statusTime } from "../game/cutText";
import type { Place, PlayerState } from "@o27/core";
import type { Order, TextKey } from "@o27/data";
import { placeBlocked } from "../game/blocked";
import { formatDuration, formatSigned, translate } from "../game/text";
import type { Lang } from "../game/text";
import { EnergyIcon, ResourceIcon } from "./icons";
import { SheetFrame } from "./SheetFrame";

interface SheetProps {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onClose: () => void;
  readonly onOrder: (order: Order) => void;
}

/** Fiche d'un lieu : un gain, une durée, un coût, un bouton. */
export function PlaceSheet({
  state,
  place,
  lang,
  onClose,
  onOrder,
}: SheetProps & { place: Place }) {
  const t = (key: TextKey): string => translate(lang, key);
  const offer = placeOffer(place);
  const trip = state.expedition;
  const mine = trip !== null && trip.place === place.id ? trip : null;
  const restingFor = (state.placeReadyAt[place.id] ?? 0) - state.now;
  const room = capacity(state, offer.resource) - state.resources[offer.resource];

  const blocked = placeBlocked(
    state,
    { mine: mine !== null, restingFor, energy: offer.energy },
    lang,
  );

  return (
    <SheetFrame
      title={t(`place.${place.kind}.name`)}
      testId="place-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      <div className="costs">
        <span className="cost cost-gain">
          <ResourceIcon id={offer.resource} />
          {formatSigned(offer.loot, lang)}
        </span>
        <span className="cost cost-time">{formatDuration(offer.durationMs, lang)}</span>
        <span className={`cost${state.energy < offer.energy ? " is-missing" : ""}`}>
          <EnergyIcon />
          {offer.energy}
        </span>
      </div>

      {mine !== null ? (
        <>
          <p className="sheet-building" data-testid="place-status">
            {statusTime(
              lang,
              mine.cancelled ? "state.returning" : "state.away",
              mine.returnsAt - state.now,
            )}
          </p>
          {!mine.cancelled && (
            <button
              type="button"
              className="button button-quiet"
              data-testid="place-cancel"
              onClick={() => {
                onOrder({ type: "cancelExpedition" });
              }}
            >
              {t("action.cancelExpedition")}
            </button>
          )}
        </>
      ) : (
        <>
          {blocked === null && room < offer.loot && (
            <p className="sheet-building" data-testid="place-warning">
              {t("state.overflow")}
            </p>
          )}
          <button
            type="button"
            className="button"
            disabled={blocked !== null}
            data-testid="place-send"
            onClick={() => {
              onOrder({ type: "sendExpedition", place: place.id });
            }}
          >
            {t("action.send")}
          </button>
          {/* La raison d'un bouton éteint, juste dessous (G-13). */}
          {blocked !== null && (
            <p className="sheet-building" data-testid="place-status">
              {blocked}
            </p>
          )}
        </>
      )}
    </SheetFrame>
  );
}
