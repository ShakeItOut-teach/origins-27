import { gestureShare } from "../game/gesture-stats";
import type { GestureStats, GestureTotal, TutorialTotal } from "../game/gesture-stats";
import type { GuardKey } from "../game/guardText";
import { portraitTotals } from "../game/portrait-stats";
import { fillText } from "../game/text";

/** Chaque tuto : commencé, fini, passé (ADR 0068). */
function TutorialStatsList({
  t,
  tutorials,
}: {
  readonly t: (key: GuardKey) => string;
  readonly tutorials: readonly TutorialTotal[];
}) {
  if (tutorials.length === 0) return null;
  return (
    <section data-testid="stats-tutorials">
      <h3 className="sheet-title">{t("stats.tutorials.title")}</h3>
      <p className="sheet-note">{t("stats.tutorials.text")}</p>
      <ul className="stat-list">
        {tutorials.map((total) => (
          <li key={total.id}>
            <span>{t(total.label)}</span>
            <small>
              {fillText(t("stats.tutorials.row"), {
                started: total.started,
                done: total.done,
                skipped: total.skipped,
              })}
            </small>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Les gestes sur l'écran du gardien (règle C-17) : les onglets et les rubriques ouverts sur
 * 30 jours (ADR 0062), du plus ouvert au moins ouvert, les tutos (ADR 0068), puis les autres
 * gestes comptés.
 */
export function GestureStatsList({
  t,
  gestures,
}: {
  readonly t: (key: GuardKey) => string;
  readonly gestures: GestureStats;
}) {
  const block = (title: GuardKey, list: readonly GestureTotal[], testId: string) =>
    list.length > 0 && (
      <section data-testid={testId}>
        <h3 className="sheet-title">{t(title)}</h3>
        <ul className="stat-list">
          {list.map((total) => (
            <li key={total.gesture}>
              <span>{t(total.label)}</span>
              <strong>{total.count}</strong>
              <small>{fillText(t("stats.share"), { n: String(gestureShare(total, list)) })}</small>
            </li>
          ))}
        </ul>
      </section>
    );
  const { figures, waters, outlines } = portraitTotals(gestures.counts);
  return (
    <>
      {block("stats.gestures.tabs", gestures.tabs, "stats-tabs")}
      {block("stats.gestures.rubrics", gestures.rubrics, "stats-rubrics")}
      <TutorialStatsList t={t} tutorials={gestures.tutorials} />
      {block("stats.tutorials.timing", gestures.tutorialTiming, "stats-tutorial-timing")}
      {block("stats.help.title", gestures.help, "stats-help")}
      {block("stats.portrait.figures", figures, "stats-figures")}
      {block("stats.portrait.waters", waters, "stats-waters")}
      {block("stats.portrait.outlines", outlines, "stats-outlines")}
      {block("stats.gestures.others", gestures.others, "stats-gestures")}
    </>
  );
}
