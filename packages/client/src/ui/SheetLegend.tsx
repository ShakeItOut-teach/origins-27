import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { sheetHasLegend, sheetLegend } from "../game/sheetLegend";
import type { SheetShown } from "../game/sheetLegend";
import { sheetShape } from "../game/sheetShape";
import type { Lang } from "../game/text";
import { GainList } from "./GainList";
import { ScreenLegend } from "./ScreenLegend";

/**
 * Le « ? » de la fiche d'un organite (G-60) : son niveau, son chantier, sa file, son prix. Aucun
 * « ? » quand la fiche n'a pas d'icône à nommer ; ni au Centrosome bâti, qui a déjà le sien.
 */
export function SheetLegend(props: {
  readonly state: PlayerState;
  readonly id: OrganelleId;
  readonly lang: Lang;
  readonly shown: SheetShown;
}) {
  const { state, id, lang, shown } = props;
  if (sheetShape(id, state.organelles[id]).full || !sheetHasLegend(state, id, shown)) return null;
  return (
    <ScreenLegend
      lang={lang}
      gesture="legendSheet"
      entries={() => sheetLegend(state, id, lang, shown)}
      testId="sheet-legend"
      lead={<GainList state={state} id={id} lang={lang} />}
    />
  );
}
