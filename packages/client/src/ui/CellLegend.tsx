import type { PlayerState } from "@o27/core";
import { cellLegend } from "../game/cellLegend";
import type { Lang } from "../game/text";
import { ScreenLegend } from "./ScreenLegend";

/** Le « ? » de la Cellule (G-60), sous la lame ou le tableau : leurs icônes, le prochain pas, la file. */
export function CellLegend(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Le tableau est montré à la place de la lame : sa marque « + » entre dans la légende. */
  readonly table: boolean;
}) {
  const { state, lang, table } = props;
  return (
    <ScreenLegend
      lang={lang}
      gesture="legendCell"
      entries={() => cellLegend(state, lang, table)}
      testId="cell-legend"
    />
  );
}
