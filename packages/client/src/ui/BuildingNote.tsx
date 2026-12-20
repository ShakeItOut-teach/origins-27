import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Order, TextKey } from "@o27/data";
import { buildingFacts } from "../game/cellFacts";
import { fillText } from "../game/researchTree";
import { formatAway, translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineFact } from "./LineFact";
import { LineIcon } from "./LineIcon";
import { UndoButton } from "./UndoButton";
import "./SheetFacts.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Le chantier en cours sur cet organite. */
  readonly building: NonNullable<PlayerState["construction"]>;
  readonly onOrder: (order: Order) => void;
}

/**
 * Dans la fiche d'un organite, en icônes (G-60) : le chantier en cours, le temps qui reste et
 * l'heure où il finit (QV-01, ADR 0082), puis l'accélérateur s'il en reste, le nombre en réserve à
 * côté de son icône. Chaque fait dit sa phrase aux lecteurs d'écran.
 */
export function BuildingNote({ state, lang, building, onOrder }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const what = fillText(t("action.boost"), { t: formatAway(BALANCE.boost.minutes * 60_000, lang) });
  return (
    <>
      <p className="sheet-work" data-testid="sheet-building">
        {buildingFacts(lang, building.endsAt, state.now).map((fact) => (
          <LineFact key={fact.label} fact={fact} />
        ))}
      </p>
      {state.boosts > 0 && (
        <button
          type="button"
          className="button button-small button-quiet sheet-boost"
          aria-label={fillText(t("boost.voice"), { what, n: state.boosts })}
          data-testid="boost-construction"
          onClick={() => {
            onOrder({ type: "useBoost", target: "construction" });
          }}
        >
          {what}
          <span className="sheet-boost-left" aria-hidden="true">
            <LineIcon name="boost" size={20} />
            {state.boosts}
          </span>
        </button>
      )}
      <UndoButton state={state} lang={lang} target="construction" onOrder={onOrder} />
    </>
  );
}
