import type { LegendEntry } from "../game/facts";
import { FactGlyph, FactLevel } from "./FactView";

export function EntrySign({ entry }: { readonly entry: LegendEntry }) {
  if (entry.mark !== undefined) return <span className="legend-mark">{entry.mark}</span>;
  if (entry.icon === null) return <FactLevel level={1} />;
  return <FactGlyph icon={entry.icon} />;
}
