import type { Order } from "@o27/data";
import { noticeDevice, toggleAutoHarvest } from "../game/autoHarvestNotice";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";

/**
 * La récolte automatique sur la carte (ADR 0090, revenue par l'ADR 0101) : un bouton rond à
 * l'icône de trait (ADR 0143), allumé quand elle est en marche. L'activer ouvre une fenêtre qui
 * dit ce qu'elle fait et ce qu'elle coûte, jusqu'à ce que le joueur coche « J'ai compris ».
 */
export function AutoHarvestButton(props: {
  readonly lang: Lang;
  readonly on: boolean;
  /** Envoie un ordre ; renvoie vrai s'il a été accepté. */
  readonly onOrder: (order: Order) => boolean;
  readonly onNotice: () => void;
}) {
  return (
    <button
      type="button"
      className={`glyph-button cut-round cut-auto${props.on ? " is-on" : ""}`}
      aria-label={translate(props.lang, "autoHarvest.name")}
      aria-pressed={props.on}
      data-testid="auto-harvest"
      onClick={() => {
        if (toggleAutoHarvest(props.on, props.onOrder, noticeDevice())) props.onNotice();
      }}
    >
      <LineIcon name="cycle" />
    </button>
  );
}
