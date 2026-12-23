import type { OrganelleNeed, PlayerState } from "@o27/core";
import type { ResourceId } from "@o27/data";
import type { Lang } from "../game/text";
import { CostLine } from "./CostLine";
import { MissingBuildings } from "./MissingBuildings";
import { MissingHint } from "./MissingHint";
import "./SheetAction.css";

/**
 * Le bouton d'une fiche d'organite et son prix, réunis en bas de la fiche : ils restent à l'écran
 * pendant que le reste défile au-dessus (ADR 0086). Un bouton éteint dit à côté ce qui manque, en
 * quantités (F-03), et les organites qu'il faut d'abord monter, chacun en lien vers sa fiche (le Noyau
 * et sa rotation, lot 3) ; l'explication longue (`MissingHint` entier) reste au-dessus, dans la fiche.
 */
export function SheetAction(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly cost: Readonly<Record<ResourceId, number>>;
  readonly durationMs: number;
  readonly label: string;
  readonly disabled: boolean;
  /** Les organites à monter avant de pouvoir agir (`orderMissing`) : le bouton reste éteint. */
  readonly missing?: readonly OrganelleNeed[];
  readonly onAct: () => void;
  /** Collé en bas de la fiche (par défaut). Pas au Centrosome : sa barre du bas est aux troupes. */
  readonly pinned?: boolean;
}) {
  const { state, lang, cost, missing = [] } = props;
  return (
    <div
      className={`sheet-action${props.pinned === false ? "" : " is-pinned"}`}
      data-testid="sheet-action-bar"
    >
      <CostLine
        state={state}
        cost={cost}
        lang={lang}
        durationMs={props.durationMs}
        testId="sheet-cost"
        paidOnly
      />
      <MissingHint state={state} cost={cost} lang={lang} brief />
      <MissingBuildings lang={lang} missing={missing} />
      <button
        type="button"
        className={`button${props.pinned === false ? " button-quiet" : ""}`}
        disabled={props.disabled || missing.length > 0}
        data-testid="sheet-action"
        data-enter={props.pinned === false ? undefined : ""}
        onClick={props.onAct}
      >
        {props.label}
      </button>
    </div>
  );
}
