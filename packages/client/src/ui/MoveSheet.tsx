import { inRichWater, moveBlocked, moveOffer } from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import type { Order, TextKey } from "@o27/data";
import { formatCoords } from "../game/coords";
import { formatArrival, moveRefusalKey } from "../game/move";
import { formatAmount, formatCountdown, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";
import { SheetFrame } from "./SheetFrame";
import { StorageHint } from "./StorageHint";

/**
 * « Se déplacer ici » (R-141, spécification partie 9) : la case touchée sur la carte, ce que
 * le trajet coûte et dure, l'heure d'arrivée, et ce qui l'empêche s'il ne peut pas partir.
 * Le moteur prévoit le refus ; une attaque d'un autre joueur, seul le serveur la connaît.
 */
export function MoveSheet(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly cell: OceanCell;
  readonly onClose: () => void;
  /** Envoie un ordre ; renvoie vrai s'il a été accepté. */
  readonly onOrder: (order: Order) => boolean;
  /** Ouvre la fiche de la Vacuole, quand la réserve est trop petite pour le prix. */
  readonly onOpenStore: () => void;
}) {
  const { state, lang, cell, onClose, onOrder, onOpenStore } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const offer = moveOffer(state, cell);
  const refusal = moveRefusalKey(moveBlocked(state, cell, false));
  const rich = inRichWater(state.worldSeed, state.seasonStart, cell, state.now);
  const cost = { ...offer.cost, proteins: 0 };
  return (
    <SheetFrame
      title={formatCoords(lang, cell)}
      testId="move-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      <p className="sheet-role">{t("label.moveText")}</p>
      {rich && (
        <p className="sheet-role move-rich" data-testid="move-rich">
          {t("label.richWatersText")}
        </p>
      )}
      <div className="costs">
        {(["sugar", "bricks"] as const).map((id) => (
          <span
            key={id}
            className={`cost${state.resources[id] < offer.cost[id] ? " is-missing" : ""}`}
          >
            <ResourceIcon id={id} />
            {formatAmount(offer.cost[id], lang)}
          </span>
        ))}
      </div>
      <p className="sheet-role" data-testid="move-trip">
        {t("label.moveTrip")
          .replace("{n}", String(offer.distance))
          .replace("{d}", formatCountdown(offer.durationMs, lang))}{" "}
        ·{" "}
        {t("label.moveArrives").replace(
          "{t}",
          formatArrival(state.now + offer.durationMs, state.now, lang),
        )}
      </p>
      <StorageHint state={state} cost={cost} lang={lang} onOpenStore={onOpenStore} />
      {refusal !== null && (
        <p className="sheet-building" data-testid="move-status">
          {t(refusal)}
        </p>
      )}
      <button
        type="button"
        className="button"
        disabled={refusal !== null}
        data-testid="move-send"
        onClick={() => {
          if (onOrder({ type: "moveCell", x: cell.x, y: cell.y })) onClose();
        }}
      >
        {t("action.moveHere")}
      </button>
    </SheetFrame>
  );
}
