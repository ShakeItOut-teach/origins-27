import { applyOrder, orderNeeds, partySize } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order, TroopId } from "@o27/data";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { MissingBuildings } from "./MissingBuildings";

/** Apprivoiser plutôt que chasser : le texte du bouton, sa note et l'ordre à envoyer. */
export interface Tame {
  readonly label: string;
  readonly note: string;
  readonly order: (party: Readonly<Record<TroopId, number>>) => Order;
}

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly tame: Tame;
  readonly party: Readonly<Record<TroopId, number>>;
  /** La raison commune de la fiche (trop loin, trop tôt…), déjà dite au-dessus. */
  readonly blocked: string | null;
  readonly onOrder: (order: Order) => boolean;
  /** Ferme la fiche de chasse avant d’ouvrir celle de l’organite qui manque. */
  readonly onLeave: () => void;
}

/**
 * Le bouton « Apprivoiser » d'une fiche de chasse. Le compagnon loge au Symbiosome : sans lui,
 * le bouton est éteint et le refus nomme l’organite, en lien vers sa fiche (ADR 0104).
 */
export function TameAction({ state, lang, tame, party, blocked, onOrder, onLeave }: Props) {
  const order = tame.order(party);
  const needs = orderNeeds(state, order.type);
  const tried = applyOrder(state, order, state.now);
  const busy = !tried.ok && tried.error === "alreadyTaming";
  return (
    <>
      <MissingBuildings lang={lang} missing={needs} onLeave={onLeave} />
      <button
        type="button"
        className="button button-quiet"
        disabled={blocked !== null || partySize(party) === 0 || needs.length > 0 || busy}
        data-testid="prey-tame"
        onClick={() => {
          onOrder(order);
        }}
      >
        {tame.label}
      </button>
      {busy && (
        <p className="sheet-building" data-testid="tame-status">
          {translate(lang, "state.alreadyTaming")}
        </p>
      )}
      <p className="sheet-role">{tame.note}</p>
    </>
  );
}
