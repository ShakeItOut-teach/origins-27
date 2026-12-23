import { recallOrder, rivalName, sortieSlots, sortieTo, sortieViews } from "@o27/core";
import type { PlayerState, Sortie, SortieView } from "@o27/core";
import type { Order } from "@o27/data";
import { ICON_NAMES, namesAt } from "./cutIcons";
import type { TripIcon } from "./cutText";
import { fightStatus } from "./cutText";
import { targetById, targetName, worldArt } from "./cutTargets";
import type { CutShow, CutSide } from "./cutTargets";
import type { MarchPhase } from "./cutTrips";
import { line } from "./facts";
import type { LegendEntry } from "./facts";
import { sortiesFull } from "./sortieText";
import { fillText, pluralForm, translate } from "./text";
import type { Lang } from "./text";

export interface March {
  readonly id: string;
  readonly name: string;
  readonly art: string;
  readonly side: CutSide;
  readonly opens: boolean;
  readonly phase: MarchPhase;
  readonly auto: boolean;
  readonly backMs: number;
  readonly voice: string;
  readonly recall: Order | null;
}

const PHASES: Readonly<Record<SortieView["phase"], MarchPhase>> = {
  gathering: "out",
  going: "out",
  fighting: "fight",
  waiting: "fight",
  returning: "back",
};

const LEGEND_ICONS = ["approach", "clash", "homeward", "cycle"] as const satisfies readonly (
  TripIcon | "cycle"
)[];

function farName(state: PlayerState, sortie: Sortie, lang: Lang): string {
  if (sortie.type === "raid") {
    return rivalName(state, sortie.rival) || translate(lang, "reports.someone");
  }
  if (sortie.type === "expedition") return translate(lang, `deposit.${sortie.kind}.name`);
  const leviathan = sortie.prey.startsWith("e:");
  return translate(lang, leviathan ? "story.kind.leviathan" : `prey.${sortie.kind}.name`);
}

function farArt(sortie: Sortie): string {
  if (sortie.type === "raid") return worldArt("rival-a");
  if (sortie.type === "expedition") return worldArt(`place-${sortie.kind}`);
  return worldArt(sortie.prey.startsWith("e:") ? "predator-2" : `prey-${sortie.kind}`);
}

function marchOf(state: PlayerState, show: CutShow, view: SortieView, lang: Lang): March | null {
  const sortie = sortieTo(state, view.target);
  if (sortie === null) return null;
  const target = targetById(state, show, view.target);
  const name = target === undefined ? farName(state, sortie, lang) : targetName(target, lang);
  const phase = PHASES[view.phase];
  const backMs = Math.max(0, view.returnsAt - state.now);
  const said = [name, fightStatus(lang, phase === "fight", phase === "out", backMs)];
  if (view.auto) said.push(translate(lang, "autoHarvest.name"));
  return {
    id: view.target,
    name,
    art: target === undefined ? farArt(sortie) : target.art,
    side: target?.side ?? "pve",
    opens: target !== undefined,
    phase,
    auto: view.auto,
    backMs,
    voice: said.join(translate(lang, "cut.listSep")),
    recall: view.canCancel ? recallOrder(state, sortie) : null,
  };
}

export function marches(state: PlayerState, show: CutShow, lang: Lang): March[] {
  return sortieViews(state)
    .map((view) => marchOf(state, show, view, lang))
    .filter((march) => march !== null)
    .sort((a, b) => a.backMs - b.backMs);
}

export function marchCount(state: PlayerState, lang: Lang): string | null {
  const { used, total } = sortieSlots(state);
  return used === 0 ? null : fillText(translate(lang, "map.filterMark"), { n: used, m: total });
}

export function marchesLeft(state: PlayerState, lang: Lang): string {
  const { free, total, nextBackAt } = sortieSlots(state);
  if (free === 0 && nextBackAt !== null) return sortiesFull(state.now, total, nextBackAt, lang);
  return fillText(translate(lang, `march.left.${pluralForm(free, lang)}`), { n: free });
}

export function marchLegend(lang: Lang, tier: number): LegendEntry[] {
  const names = namesAt(ICON_NAMES, tier);
  return LEGEND_ICONS.flatMap((icon) => {
    const found = names.find((entry) => entry.icon === icon);
    return found === undefined
      ? []
      : [{ id: icon, icon: line(icon), text: translate(lang, found.name) }];
  });
}
