import type { PlayerState } from "@o27/core";
import { useState } from "react";
import { cellLegend } from "../game/cellLegend";
import type { LegendEntry } from "../game/facts";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLegend } from "../game/useLegend";
import { IconLegend, LegendButton } from "./IconLegend";
import "./CellLegend.css";

/**
 * Le « ? » de la Cellule (G-60) : sous la lame, discret, il ouvre sur place ce que veulent dire les
 * icônes de l'écran. La légende se calcule au moment où on l'ouvre, pas à chaque tic (F-16) ;
 * Échap la referme et rend le focus au « ? ». Son ouverture est comptée (C-17).
 */
export function CellLegend({ state, lang }: { readonly state: PlayerState; readonly lang: Lang }) {
  const legend = useLegend("legendCell");
  const [entries, setEntries] = useState<readonly LegendEntry[]>([]);
  const toggle = (): void => {
    if (!legend.open) setEntries(cellLegend(state, lang));
    legend.toggle();
  };
  return (
    <div className="cell-legend" data-testid="cell-legend">
      <LegendButton legend={{ ...legend, toggle }} label={translate(lang, "legend.open")} />
      <IconLegend legend={legend} label={translate(lang, "legend.title")} entries={entries} />
    </div>
  );
}
