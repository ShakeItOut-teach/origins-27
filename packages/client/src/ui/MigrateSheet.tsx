import { migrateOffer, playerCell, zoneOpenDay } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { RESOURCE_IDS, zoneNameKey } from "@o27/data";
import type { Order, TextKey } from "@o27/data";
import { formatAmount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ResourceIcon } from "./icons";
import { SheetFrame } from "./SheetFrame";
import { StorageHint } from "./StorageHint";

/** Pourquoi on ne peut pas remonter maintenant ; `null` si on le peut. */
function migrateBlocked(
  state: PlayerState,
  offer: NonNullable<ReturnType<typeof migrateOffer>>,
  t: (key: TextKey) => string,
): string | null {
  if (!offer.open) {
    return `${t("state.zoneNotOpen")} (${t("label.opensDay").replace("{n}", String(zoneOpenDay(offer.zone)))})`;
  }
  if (state.expedition !== null || state.hunt !== null || state.raid !== null) {
    return t("state.migrateBusy");
  }
  if (RESOURCE_IDS.some((id) => state.resources[id] < offer.cost[id])) return t("state.missing");
  return null;
}

/** La fiche « Remonter » : la zone suivante, son prix, et ce qui empêche d'y aller. */
export function MigrateSheet(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onClose: () => void;
  /** Envoie un ordre ; renvoie vrai s'il a été accepté. */
  readonly onOrder: (order: Order) => boolean;
  /** Ouvre la fiche de la Vacuole, quand la réserve est trop petite pour le prix. */
  readonly onOpenStore: () => void;
  /** La cellule est remontée : la carte se centre sur sa nouvelle case. */
  readonly onMoved: (cell: { readonly x: number; readonly y: number }) => void;
}) {
  const { state, lang, onClose, onOrder, onOpenStore, onMoved } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const offer = migrateOffer(state, state.now);
  const blocked = offer === null ? null : migrateBlocked(state, offer, t);
  return (
    <SheetFrame
      title={
        offer === null
          ? t(zoneNameKey(state.zone))
          : `${t("label.migrateTo")} ${t(zoneNameKey(offer.zone))}`
      }
      testId="migrate-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      {offer === null ? (
        <p className="sheet-building" data-testid="migrate-status">
          {t("state.surface")}
        </p>
      ) : (
        <>
          <p className="sheet-role">
            {t(`zone.${String(offer.zone)}.science` as TextKey)} · {t("label.migrateText")}
          </p>
          <div className="costs">
            {RESOURCE_IDS.map((id) => (
              <span
                key={id}
                className={`cost${state.resources[id] < offer.cost[id] ? " is-missing" : ""}`}
              >
                <ResourceIcon id={id} />
                {formatAmount(offer.cost[id], lang)}
              </span>
            ))}
          </div>
          <StorageHint state={state} cost={offer.cost} lang={lang} onOpenStore={onOpenStore} />
          {blocked !== null && (
            <p className="sheet-building" data-testid="migrate-status">
              {blocked}
            </p>
          )}
          <button
            type="button"
            className="button"
            disabled={blocked !== null}
            data-testid="migrate-send"
            onClick={() => {
              if (onOrder({ type: "migrate" })) {
                onClose();
                // La case propre est oubliée : on arrive à sa case habituelle de la nouvelle zone.
                onMoved(playerCell({ ...state, zone: offer.zone, place: null }));
              }
            }}
          >
            {t("action.migrate")}
          </button>
        </>
      )}
    </SheetFrame>
  );
}
