import {
  levelCost,
  isHigherLevel,
  maxLevelOf,
  nucleusFor,
  orderMissing,
  plannedLevel,
  queueHasRoom,
  queuedDuration,
  upgradeBlock,
} from "@o27/core";
import type { OrganelleNeed, PlayerState } from "@o27/core";
import type { Order, OrganelleId, ResourceId, TextKey } from "@o27/data";
import { queuedLevels } from "./cellFacts";
import type { FactLine } from "./facts";
import { isLandRank, topRankNote } from "./landRank";
import { longestWait, shortfalls } from "./missing";
import type { Shortfall } from "./missing";
import { buildProgress } from "./slideSteps";
import { isVisible } from "./unlock";

export type LevelOrder = Extract<Order, { readonly type: "build" | "upgrade" }>;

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
}

interface Site {
  readonly busy: boolean;
  readonly held: boolean;
  readonly own: boolean;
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
    durationMs: queuedDuration(state, id, toLevel),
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
  const block = upgradeBlock(state, id, planned);
  if (block === "needsNucleus") return { kind: "nucleus", level: nucleusFor(id, planned + 1) };
  if (block !== null) {
    if (site.own) return null;
    const note = topRankNote(state, id);
    return note.kind === "needsLand" ? { kind: "land", level: note.level } : { kind: "top" };
  }
  return offerOf(state, id, planned, site);
}

function runningOf(state: PlayerState, id: OrganelleId): LevelRunning | null {
  const site = state.construction;
  if (site?.organelle !== id) return null;
  return { toLevel: site.toLevel, endsAt: site.endsAt, done: buildProgress(state, id) ?? 0 };
}

function viewOf(state: PlayerState, id: OrganelleId): LevelView {
  const busy = state.construction !== null;
  const held = busy && !queueHasRoom(state);
  const running = runningOf(state, id);
  const planned = plannedLevel(state, id);
  const waits = held && running !== null;
  const step = waits ? null : stepOf(state, id, planned, { busy, held, own: running !== null });
  const more = waits ? planned < maxLevelOf(state, id) : step?.kind === "offer";
  return {
    shown: state.organelles[id] > 0 && isVisible("upgradeButton", state.tier),
    running,
    step,
    queueFull: held && more && isVisible("buildQueue", state.tier),
  };
}

const views = new WeakMap<PlayerState, Partial<Record<OrganelleId, LevelView>>>();

export function levelView(state: PlayerState, id: OrganelleId): LevelView {
  const known = views.get(state) ?? {};
  views.set(state, known);
  return (known[id] ??= viewOf(state, id));
}

export function hasLevelLegend(state: PlayerState, id: OrganelleId, view: LevelView): boolean {
  return (
    view.shown ||
    view.running !== null ||
    view.step?.kind === "offer" ||
    queuedLevels(state, id).length > 0
  );
}
