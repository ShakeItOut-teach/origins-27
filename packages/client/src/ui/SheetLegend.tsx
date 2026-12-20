import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { sheetLegend } from "../game/sheetLegend";
import type { SheetShown } from "../game/sheetLegend";
import type { Lang } from "../game/text";
import { ScreenLegend } from "./ScreenLegend";

/** Le « ? » de la fiche d'un organite (G-60) : son niveau, son chantier, sa file, son prix. */
export function SheetLegend(props: {
  readonly state: PlayerState;
  readonly id: OrganelleId;
  readonly lang: Lang;
  readonly shown: SheetShown;
}) {
  const { state, id, lang, shown } = props;
  return (
    <ScreenLegend
      lang={lang}
      gesture="legendSheet"
      entries={() => sheetLegend(state, id, lang, shown)}
      testId="sheet-legend"
    />
  );
}
