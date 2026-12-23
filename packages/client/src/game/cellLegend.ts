/**
 * La légende du « ? » de la Cellule (G-60) : chaque icône que l'écran montre, une fois, et
 * d'aucune autre — les niveaux de la lame, la file, le prochain pas, chaque ligne de la file et le
 * bouton qui la retire ; sur le tableau, le « + » de ce qui est possible maintenant. Calculée seulement quand on l'ouvre (F-16).
 */
import type { PlayerState } from "@o27/core";
import { organelleWaiting } from "./buildingHomes";
import { queueLines } from "./buildQueue";
import { nextStepFact } from "./cellFacts";
import { cellSlots } from "./cellSlots";
import { factIcons, legendOf, line } from "./facts";
import type { FactIcon, LegendEntry } from "./facts";
import { canStep, nextStep } from "./slideSteps";
import { badgeNumber, waitingLabel } from "./tabs";
import type { Rubric, Waiting } from "./tabs";
import { translate } from "./text";
import type { Lang } from "./text";

export function cellLegend(
  state: PlayerState,
  lang: Lang,
  table = false,
  waiting: Partial<Record<Rubric, Waiting>> = {},
): LegendEntry[] {
  const icons: (FactIcon | "level")[] = [];
  if (cellSlots(state).some((slot) => slot.level > 0)) icons.push("level");
  if (state.buildQueue.length > 0) icons.push(line("queue"));
  const step = nextStep(state);
  if (step !== null) icons.push(...factIcons([nextStepFact(lang, step)]));
  const lines = queueLines(state, lang);
  icons.push(...factIcons(lines.flatMap((one) => [one.what, ...one.costs, ...one.when])));
  if (lines.length > 0) icons.push(line("remove"));
  const entries = legendOf(lang, icons);
  const marks = cellSlots(state).flatMap(({ id }): LegendEntry[] => {
    const wait = organelleWaiting(id, waiting);
    if (wait === undefined || wait.count <= 0) return [];
    const text = waitingLabel(lang, translate(lang, `organelle.${id}.name`), wait);
    const drawn =
      wait.tone === "reward"
        ? { mark: "", look: "wait-dot on-legend" }
        : { mark: String(badgeNumber(wait.count)), look: "wait-badge" };
    return [{ id: `waiting-${id}`, icon: null, ...drawn, text }];
  });
  const ready: LegendEntry = {
    id: "ready",
    icon: null,
    mark: translate(lang, "slide.readyMark"),
    text: translate(lang, "legend.ready"),
  };
  if (table && cellSlots(state).some((slot) => canStep(state, slot.id))) marks.push(ready);
  const level = entries.at(-1)?.id === "level" ? entries.length - 1 : entries.length;
  return [...entries.slice(0, level), ...marks, ...entries.slice(level)];
}
