import {
  levelCost,
  levelDuration,
  isHigherLevel,
  maxLevelOf,
  nucleusCap,
  orderMissing,
  plannedLevel,
  queueHasRoom,
} from "@o27/core";
import type { OrganelleNeed, PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { OrganelleId, ResourceId, TextKey } from "@o27/data";
import { queuedLevels } from "./cellFacts";
import type { FactLine } from "./facts";
import { isLandRank, topRankNote } from "./landRank";
import { longestWait, shortfalls } from "./missing";
import type { Shortfall } from "./missing";
import { buildProgress } from "./slideSteps";
import { isTierOpen, isVisible } from "./unlock";

export type LevelOrder =
  | { readonly type: "build"; readonly organelle: OrganelleId }
  | { readonly type: "upgrade"; readonly organelle: OrganelleId };

export interface LevelOffer {
  readonly kind: "offer";
  readonly order: LevelOrder;
  readonly verb: TextKey;
  readonly icon: FactLine;
  readonly toLevel: number;
  readonly cost: Readonly<Record<ResourceId, number>>;
  readonly durationMs: number;
  readonly lacks: readonly Shortfall[];
  readonly waitMs: number | null;
  readonly missing: readonly OrganelleNeed[];
  readonly blocked: boolean;
  readonly land: boolean;
  readonly further: boolean;
}

export type LevelStep =
  | LevelOffer
  | { readonly kind: "nucleus"; readonly level: number }
  | { readonly kind: "land"; readonly level: number }
  | { readonly kind: "top" };

export interface LevelRunning {
  readonly toLevel: number;
  readonly endsAt: number;
  readonly done: number;
}

export interface LevelView {
  readonly shown: boolean;
  readonly running: LevelRunning | null;
  readonly step: LevelStep | null;
  readonly queueFull: boolean;
  readonly nextIn: number | null;
}

interface Site {
  readonly busy: boolean;
  readonly held: boolean;
}

function look(site: Site, planned: number): Pick<LevelOffer, "verb" | "icon"> {
  if (site.busy && !site.held) return { verb: "action.queue", icon: "queue" };
  return planned === 0
    ? { verb: "action.build", icon: "build" }
    : { verb: "action.upgrade", icon: "levelUp" };
}

function offerOf(state: PlayerState, id: OrganelleId, planned: number, site: Site): LevelOffer {
  const toLevel = planned + 1;
  const order: LevelOrder = { type: planned === 0 ? "build" : "upgrade", organelle: id };
  const cost = levelCost(state, id, toLevel);
  const lacks = shortfalls(state, cost);
  const missing = orderMissing(state, order);
  const land = isLandRank(state, id, toLevel);
  return {
    kind: "offer",
    order,
    ...look(site, planned),
    ...{ toLevel, cost, lacks, missing, land },
    durationMs: levelDuration(state, id, toLevel),
    waitMs: longestWait(lacks),
    blocked: site.held || lacks.length > 0 || missing.length > 0,
    further: !land && state.organelles[id] > 0 && isHigherLevel(id, toLevel),
  };
}

function stepOf(
  state: PlayerState,
  id: OrganelleId,
  planned: number,
  site: Site,
): LevelStep | null {
  const canUpgrade = isVisible("upgradeButton", state.tier);
  if (planned > 0 && !canUpgrade) return null;
  if (planned >= maxLevelOf(state, id)) {
    if (planned > state.organelles[id]) return null;
    const note = topRankNote(state, id);
    return note.kind === "needsLand" ? { kind: "land", level: note.level } : { kind: "top" };
  }
  if (planned > 0 && planned + 1 > nucleusCap(state, id)) {
    const ahead = id === "vacuole" ? BALANCE.nucleusRule.storageAhead : 0;
    return { kind: "nucleus", level: planned + 1 - ahead };
  }
  return offerOf(state, id, planned, site);
}

function runningOf(state: PlayerState, id: OrganelleId): LevelRunning | null {
  const site = state.construction;
  if (site?.organelle !== id) return null;
  return { toLevel: site.toLevel, endsAt: site.endsAt, done: buildProgress(state, id) ?? 0 };
}

function whyHeld(state: PlayerState, more: boolean): Pick<LevelView, "queueFull" | "nextIn"> {
  if (!more) return { queueFull: false, nextIn: null };
  if (isTierOpen(BALANCE.buildQueue.tier, state.tier)) return { queueFull: true, nextIn: null };
  const left = (state.construction?.endsAt ?? state.now) - state.now;
  return { queueFull: false, nextIn: left > 0 ? left : null };
}

export function levelView(state: PlayerState, id: OrganelleId): LevelView {
  const busy = state.construction !== null;
  const held = busy && !queueHasRoom(state);
  const running = runningOf(state, id);
  const planned = plannedLevel(state, id);
  const waits = held && running !== null;
  const step = waits ? null : stepOf(state, id, planned, { busy, held });
  const more = waits ? planned < maxLevelOf(state, id) : step?.kind === "offer";
  return {
    shown: state.organelles[id] > 0 && isVisible("upgradeButton", state.tier),
    running,
    step,
    ...whyHeld(state, held && more),
  };
}

export function hasLevelLegend(state: PlayerState, id: OrganelleId, view: LevelView): boolean {
  return (
    view.shown ||
    view.running !== null ||
    view.step?.kind === "offer" ||
    queuedLevels(state, id).length > 0
  );
}
