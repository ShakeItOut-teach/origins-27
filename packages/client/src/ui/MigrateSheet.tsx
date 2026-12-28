import { migrateArrival, migrateOffer } from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import { zoneNameKey, zoneScienceKey } from "@o27/data";
import type { Order, TextKey } from "@o27/data";
import { migrateRefusal, surfaceText } from "../game/move";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { SheetFrame } from "./SheetFrame";
import { StorageHint } from "./StorageHint";
import { ZoneCost } from "./ZoneCost";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onClose: () => void;
  /** Envoie un ordre ; renvoie vrai s'il a été accepté. */
  readonly onOrder: (order: Order) => boolean;
  /** Ouvre la fiche de la Vacuole, quand la réserve est trop petite pour le prix. */
  readonly onOpenStore: () => void;
  /** La cellule est remontée : la carte se centre sur sa nouvelle case. */
  readonly onMoved: (cell: { readonly x: number; readonly y: number }) => void;
}

/** La fiche « Remonter » : la zone suivante, son prix, et ce qui empêche d'y aller. */
export function MigrateSheet(props: Props) {
  const { state, lang, onClose, onMoved } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const offer = migrateOffer(state, state.now);
  const go = (order: Order, arrival: OceanCell | null): void => {
    if (!props.onOrder(order)) return;
    onClose();
    if (arrival !== null) onMoved(arrival);
  };
  return (
    <SheetFrame
      title={
        offer === null
          ? t(zoneNameKey(state.zone))
          : t("label.migrateToZone").replace("{zone}", t(zoneNameKey(offer.zone)))
      }
      testId="migrate-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      <RisePart {...props} onGo={go} />
    </SheetFrame>
  );
}

function RisePart(
  props: Props & { readonly onGo: (order: Order, arrival: OceanCell | null) => void },
) {
  const { state, lang, onOpenStore, onGo } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const offer = migrateOffer(state, state.now);
  // Le refus vient du moteur ; l'écran ne fait que le dire.
  const blocked = migrateRefusal(state, lang);
  if (offer === null) {
    return (
      <p className="sheet-building" data-testid="migrate-status">
        {surfaceText(state, lang)}
      </p>
    );
  }
  return (
    <>
      <p className="sheet-role">
        {t("label.migrateAbout")
          .replace("{science}", t(zoneScienceKey(offer.zone)))
          .replace("{text}", t("label.migrateText"))}
      </p>
      <ZoneCost cost={offer.cost} lang={lang} held={state.resources} />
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
          onGo({ type: "migrate" }, migrateArrival(state));
        }}
      >
        {t("action.migrate")}
      </button>
    </>
  );
}
