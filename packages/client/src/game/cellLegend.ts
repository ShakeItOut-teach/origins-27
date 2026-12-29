import { boostChoices } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { boostLegend } from "./boostWords";
import { organelleWaiting } from "./buildingHomes";
import { queueLines, queueShown, runningLine } from "./buildQueue";
import { nextStepFact } from "./cellFacts";
import { cellSlots } from "./cellSlots";
import { factIcons, legendOf, line } from "./facts";
import type { FactIcon, LegendEntry } from "./facts";
import { canStep, nextStep } from "./slideSteps";
import { badgeNumber, waitingLabel } from "./tabs";
import type { Rubric, Waiting } from "./tabs";
import { translate } from "./text";
import type { Lang } from "./text";

export function queueLegend(state: PlayerState, lang: Lang): LegendEntry[] {
  const running = runningLine(state, lang);
  const lines = queueLines(state, lang);
  const head = running === null ? [] : factIcons([running.what, ...running.when]);
  const boost = boostChoices(state, "construction").length > 0 ? [line("boost")] : [];
  const waiting = factIcons(lines.flatMap((one) => [one.what, ...one.costs, ...one.when]));
  const remove = lines.some((one) => one.removeLabel !== null) ? [line("remove")] : [];
  const icons = [line("queue"), ...head, ...boost, ...waiting, ...remove];
  return legendOf(lang, icons, undefined, boostLegend(state.tier));
}

export function cellLegend(
  state: PlayerState,
  lang: Lang,
  table = false,
  waiting: Partial<Record<Rubric, Waiting>> = {},
): LegendEntry[] {
  const icons: (FactIcon | "level")[] = [];
  if (cellSlots(state).some((slot) => slot.level > 0)) icons.push("level");
  if (queueShown(state)) icons.push(line("queue"));
  const step = nextStep(state);
  if (step !== null) icons.push(...factIcons([nextStepFact(lang, step)]));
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
