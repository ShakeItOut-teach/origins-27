import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Order, TextKey } from "@o27/data";
import { leftHoles } from "../game/doneAt";
import { fillText } from "../game/researchTree";
import { formatAway, translate } from "../game/text";
import type { Lang } from "../game/text";
import { UndoButton } from "./UndoButton";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Le chantier en cours sur cet organite. */
  readonly building: NonNullable<PlayerState["construction"]>;
  readonly onOrder: (order: Order) => void;
}

/**
 * Dans la fiche d'un organite : le chantier en cours, le temps qui reste et l'heure où il finit
 * (QV-01, ADR 0082), puis l'accélérateur s'il en reste.
 */
export function BuildingNote({ state, lang, building, onOrder }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <>
      <p className="sheet-building" data-testid="sheet-building">
        {fillText(t("left.building"), leftHoles(building.endsAt, state.now, lang))}
      </p>
      {state.boosts > 0 && (
        <button
          type="button"
          className="button button-small button-quiet"
          data-testid="boost-construction"
          onClick={() => {
            onOrder({ type: "useBoost", target: "construction" });
          }}
        >
          {t("action.boost").replace("{t}", formatAway(BALANCE.boost.minutes * 60_000, lang))} ·{" "}
          {t("boost.left").replace("{n}", String(state.boosts))}
        </button>
      )}
      <UndoButton state={state} lang={lang} target="construction" onOrder={onOrder} />
    </>
  );
}
