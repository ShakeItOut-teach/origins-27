import { boostChoices } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { boostLegend } from "./boostWords";
import { costFacts, queuedLevels } from "./cellFacts";
import { factIcons, legendOf, line } from "./facts";
import type { FactIcon, LegendEntry } from "./facts";
import { levelView } from "./levelButton";
import type { LevelStep } from "./levelButton";
import type { Lang } from "./text";

function stepIcons(step: LevelStep | null, lang: Lang): (FactIcon | "level")[] {
  if (step === null) return [];
  if (step.kind === "top") return [line("done")];
  if (step.kind !== "offer") return [line("levelUp"), line("lock")];
  const timed = step.lacks.length === 0 || step.waitMs !== null;
  return [
    line(step.icon),
    ...factIcons(costFacts(lang, step.cost)),
    ...(timed ? [line("time")] : []),
  ];
}

export function sheetLegend(state: PlayerState, id: OrganelleId, lang: Lang): LegendEntry[] {
  const { shown, running, step } = levelView(state, id);
  const icons: (FactIcon | "level")[] = [];
  if (shown) icons.push("level");
  if (running !== null) {
    icons.push(line("levelUp"), line("time"), line("clock"));
    if (boostChoices(state, "construction").length > 0) icons.push(line("boost"));
  }
  if (queuedLevels(state, id).length > 0) icons.push(line("queue"), "level");
  icons.push(...stepIcons(step, lang));
  return legendOf(lang, icons, undefined, {
    ...boostLegend(state.tier),
    lock: "legend.closed",
    done: "level.top",
  });
}

export function arrivalLegend(
  state: PlayerState,
  arrived: OrganelleId | null,
  lang: Lang,
  entries: LegendEntry[],
): LegendEntry[] {
  if (arrived === null) return entries;
  const own = sheetLegend(state, arrived, lang);
  const named = new Set(own.map((entry) => entry.id));
  return [...own, ...entries.filter((entry) => !named.has(entry.id))];
}
