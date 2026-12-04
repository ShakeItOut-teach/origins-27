import type { TextKey } from "@o27/data";
import { gestureShare } from "../game/gesture-stats";
import type { GestureStats, GestureTotal } from "../game/gesture-stats";

/**
 * Les gestes sur l'écran du gardien (règle C-17) : les onglets et les rubriques ouverts sur
 * 30 jours (ADR 0062), du plus ouvert au moins ouvert, puis les autres gestes comptés.
 */
export function GestureStatsList({
  t,
  gestures,
}: {
  readonly t: (key: TextKey) => string;
  readonly gestures: GestureStats;
}) {
  const block = (title: TextKey, list: readonly GestureTotal[], testId: string) =>
    list.length > 0 && (
      <section data-testid={testId}>
        <h3 className="sheet-title">{t(title)}</h3>
        <ul className="stat-list">
          {list.map((total) => (
            <li key={total.gesture}>
              <span>{total.label === null ? total.gesture : t(total.label)}</span>
              <strong>{total.count}</strong>
              <small>{`${String(gestureShare(total, list))} %`}</small>
            </li>
          ))}
        </ul>
      </section>
    );
  return (
    <>
      {block("stats.gestures.tabs", gestures.tabs, "stats-tabs")}
      {block("stats.gestures.rubrics", gestures.rubrics, "stats-rubrics")}
      {block("stats.gestures.others", gestures.others, "stats-gestures")}
    </>
  );
}
