import { harvestRoom, placeOffer, restingMs, sortieAt } from "@o27/core";
import type { Place, PlayerState } from "@o27/core";
import type { Order, TextKey } from "@o27/data";
import { placeBlocked } from "../game/blocked";
import { formatEnergy } from "../game/energyText";
import { formatDuration, formatSigned, translate } from "../game/text";
import type { Lang } from "../game/text";
import { EnergyIcon, ResourceIcon } from "./icons";
import { MarchNow } from "./MarchNow";
import { SheetFrame } from "./SheetFrame";

interface SheetProps {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onClose: () => void;
  readonly onOrder: (order: Order) => boolean;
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
  const offer = placeOffer(place, state);
  const mine = sortieAt(state, "expedition", place.id);
  const restingFor = restingMs(state, place.id);
  const room = harvestRoom(state, offer.resource);

  const blocked = placeBlocked(state, { place: place.id, restingFor, energy: offer.energy }, lang);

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
          {formatEnergy(offer.energy, lang)}
        </span>
      </div>

      {mine !== null ? (
        <MarchNow {...{ state, lang, onOrder }} sortie={mine} name="place" />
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
              if (onOrder({ type: "sendExpedition", place: place.id })) onClose();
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
