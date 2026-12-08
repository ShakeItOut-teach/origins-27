import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Order, TextKey } from "@o27/data";
import { formatAway, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Le chantier en cours sur cet organite. */
  readonly building: NonNullable<PlayerState["construction"]>;
  readonly onOrder: (order: Order) => void;
}

/**
 * Dans la fiche d'un organite : le chantier en cours et le temps qui reste, puis l'accélérateur
 * s'il en reste.
 */
export function BuildingNote({ state, lang, building, onOrder }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <>
      <p className="sheet-building">
        {t("state.building")} · {formatDuration(building.endsAt - state.now)}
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
    </>
  );
}
