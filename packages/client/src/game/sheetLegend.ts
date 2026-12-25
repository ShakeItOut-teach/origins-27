import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { costFacts, queuedLevels } from "./cellFacts";
import { factIcons, legendOf, line } from "./facts";
import type { FactIcon, LegendEntry } from "./facts";
import { levelView } from "./levelButton";
import type { LevelStep } from "./levelButton";
import type { Lang } from "./text";

function stepIcons(step: LevelStep | null, lang: Lang): (FactIcon | "level")[] {
  if (step === null || step.kind === "top") return [];
  if (step.kind !== "offer") return [line("levelUp"), line("lock")];
  return [line(step.icon), ...factIcons(costFacts(lang, step.cost)), line("time")];
}

export function sheetLegend(state: PlayerState, id: OrganelleId, lang: Lang): LegendEntry[] {
  const { shown, running, step } = levelView(state, id);
  const icons: (FactIcon | "level")[] = [];
  if (shown) icons.push("level");
  if (running !== null) {
    icons.push(line("levelUp"), line("time"), line("clock"));
    if (state.boosts > 0) icons.push(line("boost"));
  }
  if (queuedLevels(state, id).length > 0) icons.push(line("queue"), "level");
  icons.push(...stepIcons(step, lang));
  return legendOf(lang, icons, undefined, { lock: "legend.closed" });
}

export function arrivalLegend(
  arrived: PlayerState | null,
  lang: Lang,
  entries: LegendEntry[],
): LegendEntry[] {
  if (arrived === null) return entries;
  const own = sheetLegend(arrived, "plasmid", lang);
  const named = new Set(own.map((entry) => entry.id));
  return [...own, ...entries.filter((entry) => !named.has(entry.id))];
}
