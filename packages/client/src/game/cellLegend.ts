/**
 * La légende du « ? » de la Cellule (G-60) : chaque icône que l'écran montre, une fois, et
 * d'aucune autre — les niveaux de la lame, la file, le prochain pas, chaque ligne de la file et le
 * bouton qui la retire. Calculée seulement quand on l'ouvre (F-16).
 */
import type { PlayerState } from "@o27/core";
import { queueLines } from "./buildQueue";
import { nextStepFact } from "./cellFacts";
import { cellSlots } from "./cellSlots";
import { factIcons, legendOf, line } from "./facts";
import type { FactIcon, LegendEntry } from "./facts";
import { nextStep } from "./slideSteps";
import type { Lang } from "./text";

export function cellLegend(state: PlayerState, lang: Lang): LegendEntry[] {
  const icons: (FactIcon | "level")[] = [];
  if (cellSlots(state).some((slot) => slot.level > 0)) icons.push("level");
  if (state.buildQueue.length > 0) icons.push(line("queue"));
  const step = nextStep(state);
  if (step !== null) icons.push(...factIcons([nextStepFact(lang, step)]));
  const lines = queueLines(state, lang);
  icons.push(...factIcons(lines.flatMap((one) => [one.what, ...one.costs, ...one.when])));
  if (lines.length > 0) icons.push(line("remove"));
  return legendOf(lang, icons);
}
