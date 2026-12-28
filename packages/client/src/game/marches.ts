import {
  heldAt,
  isPlayerId,
  occupantSince,
  recallOrder,
  sortieRoom,
  sortieSlots,
  sortieTo,
  sortieViews,
} from "@o27/core";
import type { PlayerState, Sortie, SortieView } from "@o27/core";
import type { Order } from "@o27/data";
import { ICON_NAMES, namesAt } from "./cutIcons";
import type { TripIcon } from "./cutText";
import { marchStatus } from "./cutText";
import { depositArt, predatorArt, preyArt, targetName } from "./cutTargets";
import type { CutSide, CutTarget, TargetArt } from "./cutTargets";
import { MARCH_PHASES } from "./cutTrips";
import type { MarchPhase } from "./cutTrips";
import { line } from "./facts";
import type { LegendEntry } from "./facts";
import { playerLook } from "./playerLook";
import { raidFoe, raidTime, rivalOrUnknown } from "./reportText";
import { sortiesFull } from "./sortieText";
import { fillText, pluralForm, translate } from "./text";
import type { Lang } from "./text";

type TargetOf = (id: string) => CutTarget | undefined;

export interface March {
  readonly id: string;
  readonly name: string;
  readonly art: TargetArt;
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
  if (sortie.type === "raid")
    return rivalOrUnknown(lang, state, raidFoe(state, sortie), "alone", raidTime(sortie));
  if (sortie.type === "expedition") return translate(lang, `deposit.${sortie.kind}.name`);
  const leviathan = sortie.prey.startsWith("e:");
  return translate(lang, leviathan ? "event.leviathan.name" : `prey.${sortie.kind}.name`);
}

function farArt(state: PlayerState, sortie: Sortie): TargetArt {
  if (sortie.type === "raid") return playerLook(state, raidFoe(state, sortie), raidTime(sortie));
  if (sortie.type === "expedition") return depositArt(sortie.kind);
  return sortie.prey.startsWith("e:") ? predatorArt(2) : preyArt(sortie.kind);
}

function farSide(state: PlayerState, sortie: Sortie): CutSide {
  if (sortie.type !== "raid") return "pve";
  const isPlayer = sortie.versus !== undefined || isPlayerId(state, sortie.rival, raidTime(sortie));
  return isPlayer ? "pvp" : "pve";
}

function isRetaken(state: PlayerState, sortie: Sortie): boolean {
  if (sortie.type !== "raid") return false;
  const held = heldAt(occupantSince(state, sortie.rival), raidTime(sortie));
  return !held || raidFoe(state, sortie) === "";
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
  const shown = isRetaken(state, sortie) ? undefined : target;
  const name = shown === undefined ? farName(state, sortie, lang) : targetName(shown, lang);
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
    art: shown === undefined ? farArt(state, sortie) : shown.art,
    side: shown?.side ?? farSide(state, sortie),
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
  const { used, total } = sortieRoom(state);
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
