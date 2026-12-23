import { recallOrder, rivalFace, rivalName, sortieSlots, sortieTo, sortieViews } from "@o27/core";
import type { PlayerState, Sortie, SortieView } from "@o27/core";
import type { Order } from "@o27/data";
import { ICON_NAMES, namesAt } from "./cutIcons";
import type { TripIcon } from "./cutText";
import { marchStatus } from "./cutText";
import { depositArt, predatorArt, preyArt, rivalArt, targetName } from "./cutTargets";
import type { CutSide, CutTarget } from "./cutTargets";
import { MARCH_PHASES } from "./cutTrips";
import type { MarchPhase } from "./cutTrips";
import { line } from "./facts";
import type { LegendEntry } from "./facts";
import { sortiesFull } from "./sortieText";
import { fillText, pluralForm, translate } from "./text";
import type { Lang } from "./text";

type TargetOf = (id: string) => CutTarget | undefined;

export interface March {
  readonly id: string;
  readonly name: string;
  readonly art: string;
  readonly side: CutSide;
  readonly opens: boolean;
  readonly phase: MarchPhase;
  readonly auto: boolean;
  readonly backMs: number | null;
  readonly voice: string;
  readonly recall: Order | null;
}

const LEGEND_ICONS = [
  "approach",
  "clash",
  "homeward",
  "cycle",
  "march",
] as const satisfies readonly (TripIcon | "cycle" | "march")[];

function farName(state: PlayerState, sortie: Sortie, lang: Lang): string {
  if (sortie.type === "raid") {
    return rivalName(state, sortie.rival) || translate(lang, "reports.someone");
  }
  if (sortie.type === "expedition") return translate(lang, `deposit.${sortie.kind}.name`);
  const leviathan = sortie.prey.startsWith("e:");
  return translate(lang, leviathan ? "event.leviathan.name" : `prey.${sortie.kind}.name`);
}

function farArt(state: PlayerState, sortie: Sortie): string {
  if (sortie.type === "raid") return rivalArt(rivalFace(state, sortie.rival)?.hue ?? 0);
  if (sortie.type === "expedition") return depositArt(sortie.kind);
  return sortie.prey.startsWith("e:") ? predatorArt(2) : preyArt(sortie.kind);
}

function farSide(state: PlayerState, sortie: Sortie): CutSide {
  const isHuman = sortie.type === "raid" && rivalFace(state, sortie.rival)?.human === true;
  return isHuman ? "pvp" : "pve";
}

function marchOf(
  state: PlayerState,
  targetOf: TargetOf,
  view: SortieView,
  lang: Lang,
): March | null {
  const sortie = sortieTo(state, view.target);
  if (sortie === null) return null;
  const target = targetOf(view.target);
  const name = target === undefined ? farName(state, sortie, lang) : targetName(target, lang);
  const phase = MARCH_PHASES[view.phase];
  const left = view.returnsAt - state.now;
  const backMs = view.phase === "waiting" && left <= 0 ? null : Math.max(0, left);
  const said = [
    name,
    backMs === null ? translate(lang, "versus.waiting") : marchStatus(lang, phase, backMs),
  ];
  if (view.auto) said.push(translate(lang, "autoHarvest.name"));
  return {
    id: view.target,
    name,
    art: target === undefined ? farArt(state, sortie) : target.art,
    side: target?.side ?? farSide(state, sortie),
    opens: target !== undefined,
    phase,
    auto: view.auto,
    backMs,
    voice: said.join(translate(lang, "cut.listSep")),
    recall: view.canCancel ? recallOrder(state, sortie) : null,
  };
}

export function marches(state: PlayerState, targetOf: TargetOf, lang: Lang): March[] {
  return sortieViews(state)
    .map((view) => marchOf(state, targetOf, view, lang))
    .filter((march) => march !== null)
    .sort((a, b) => (a.backMs ?? 0) - (b.backMs ?? 0));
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
