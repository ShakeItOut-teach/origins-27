import type { PlayerState } from "@o27/core";
import type { ResourceId } from "@o27/data";
import type { Lang } from "../game/text";
import { CostLine } from "./CostLine";
import { MissingHint } from "./MissingHint";
import "./SheetAction.css";

/**
 * Le bouton d'une fiche d'organite et son prix, réunis en bas de la fiche : ils restent à l'écran
 * pendant que le reste défile au-dessus (ADR 0086). Un bouton éteint dit à côté ce qui manque, en
 * quantités (F-03) ; l'explication longue (`MissingHint` entier) reste au-dessus, dans la fiche.
 */
export function SheetAction(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly cost: Readonly<Record<ResourceId, number>>;
  readonly durationMs: number;
  readonly label: string;
  readonly disabled: boolean;
  readonly onAct: () => void;
  /** Collé en bas de la fiche (par défaut). Pas au Centrosome : sa barre du bas est aux troupes. */
  readonly pinned?: boolean;
}) {
  const { state, lang, cost } = props;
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
      <button
        type="button"
        className="button"
        disabled={props.disabled}
        data-testid="sheet-action"
        data-enter=""
        onClick={props.onAct}
      >
        {props.label}
      </button>
    </div>
  );
}
