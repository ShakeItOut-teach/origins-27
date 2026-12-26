import type { ReactNode } from "react";
import { centrosomeText } from "../game/centrosomeText";
import type { LegendEntry } from "../game/facts";
import type { Lang } from "../game/text";
import type { useLegend } from "../game/useLegend";
import { useReveal } from "../game/useReveal";
import { EntrySign } from "./EntrySign";

export interface HelpRow {
  readonly id: string;
  readonly sign: ReactNode;
  readonly text: string;
}

const sheetRow = (entry: LegendEntry): HelpRow => ({
  id: `sheet-${entry.id}`,
  sign: <EntrySign entry={entry} />,
  text: entry.text,
});

export function HelpPage(props: {
  readonly lang: Lang;
  readonly legend: ReturnType<typeof useLegend>;
  readonly rows: readonly HelpRow[];
  readonly sheet: readonly LegendEntry[];
  readonly children: ReactNode;
}) {
  const { lang, legend, rows, sheet, children } = props;
  const shown = useReveal(legend.open, "start");
  if (!legend.open) return null;
  return (
    <div
      ref={legend.panel}
      id={legend.id}
      role="region"
      aria-label={centrosomeText(lang, "sheet.about")}
      tabIndex={-1}
    >
      <div ref={shown} className="centro-help-top" />
      {children}
      <dl className="centro-help" data-testid="centro-help">
        {[...rows, ...sheet.map(sheetRow)].map((row) => (
          <div key={row.id} data-testid={`centro-help-${row.id}`}>
            <dt>{row.sign}</dt>
            <dd>{row.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
