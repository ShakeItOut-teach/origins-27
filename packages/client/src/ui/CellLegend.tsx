import type { PlayerState } from "@o27/core";
import { cellLegend } from "../game/cellLegend";
import type { Lang } from "../game/text";
import { ScreenLegend } from "./ScreenLegend";

/** Le « ? » de la Cellule (G-60), sous la lame : les icônes de la lame, du prochain pas, de la file. */
export function CellLegend({ state, lang }: { readonly state: PlayerState; readonly lang: Lang }) {
  return (
    <ScreenLegend
      lang={lang}
      gesture="legendCell"
      entries={() => cellLegend(state, lang)}
      testId="cell-legend"
    />
  );
}
