import type { Gesture } from "@o27/data";
import { useState } from "react";
import type { ReactNode } from "react";
import type { LegendEntry } from "../game/facts";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLegend } from "../game/useLegend";
import { IconLegend, LegendButton } from "./IconLegend";
import "./ScreenLegend.css";

/**
 * Le « ? » d'un écran (G-60) : discret, à droite, il ouvre sur place ce que veulent dire les
 * icônes de l'écran. `entries` n'est appelé qu'au moment où on l'ouvre, jamais à chaque tic
 * (F-16) ; Échap referme la légende et rend le focus au « ? ». `gesture` compte l'ouverture (C-17).
 */
export function ScreenLegend(props: {
  readonly lang: Lang;
  readonly gesture: Gesture;
  readonly entries: () => readonly LegendEntry[];
  readonly testId: string;
  readonly lead?: ReactNode;
}) {
  const legend = useLegend(props.gesture);
  const [entries, setEntries] = useState<readonly LegendEntry[]>([]);
  const toggle = (): void => {
    if (!legend.open) setEntries(props.entries());
    legend.toggle();
  };
  return (
    <div className="screen-legend" data-testid={props.testId}>
      <LegendButton legend={{ ...legend, toggle }} label={translate(props.lang, "legend.open")} />
      <IconLegend
        legend={legend}
        label={translate(props.lang, "legend.title")}
        entries={entries}
        lead={props.lead}
      />
    </div>
  );
}
