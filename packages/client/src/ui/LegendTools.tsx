import type { OceanCell } from "@o27/core";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { CutGoTo } from "./CutGoTo";
import { LineIcon } from "./LineIcon";

export interface MapActions {
  readonly onTable: (() => void) | null;
  readonly onGoTo: ((spot: OceanCell) => void) | null;
}

export function LegendTools({ lang, onTable, onGoTo }: MapActions & { readonly lang: Lang }) {
  if (onTable === null && onGoTo === null) return null;
  return (
    <div className="cut-actions" data-testid="cut-actions">
      {onTable !== null && (
        <button
          type="button"
          className="button button-quiet cut-action"
          data-testid="map-to-table"
          onClick={onTable}
        >
          <LineIcon name="table" />
          {translate(lang, "cut.toTable")}
        </button>
      )}
      {onGoTo !== null && <CutGoTo lang={lang} onGo={onGoTo} />}
    </div>
  );
}
