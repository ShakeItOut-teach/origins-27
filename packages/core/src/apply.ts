/** Point d'entrée du moteur : appliquer un ordre du joueur à un instant donné. */
import { BALANCE } from "@o27/data";
import type { Order } from "@o27/data";
import { advance } from "./advance";
import { allianceOrder, autoHelp } from "./alliance";
import { declareWar, makePeace, voteLeader } from "./politics";
import { leaveWater } from "./apex";
import { rewardOrder } from "./chests";
import { drill } from "./drills";
import { trackFights } from "./amber";
import { cancelExpedition, gather, sendExpedition } from "./expeditions";
import { releaseCompanion, shareGene } from "./companion";
import { research } from "./evolutions";
import { undoStart } from "./undo";
import { useBoost } from "./boost";
import { choosePath, previewed } from "./paths";
import { trainTroop } from "./births";
import type { PreviewContext } from "./paths";
import { capacity, tapYield } from "./stats";
import type { GameEvent, OrderErrorCode, OrderResult, OrganelleNeed, PlayerState } from "./types";
import { claimQuest, trackQuests } from "./quests";
import { trackReports } from "./reports";
import { isSettingOrder, settingOrder } from "./settings";
import { isAlly, reachableRivals } from "./rivals";
import { spyOn } from "./spy";
import { reinforceAlly, spyHuman } from "./versus";
import type { VersusContext } from "./versus";
import { orderTier, seasonDay } from "./unlock";
import { orderMissing } from "./rotation";
import { unqueue } from "./build-queue";
import { build, upgrade } from "./construction";
import { cancelHunt, cancelRaid } from "./recall";
import { huntLeviathan, huntPredator, sendHunt, strikeHunt, tamePredator } from "./hunt-orders";
import { sendRaid, strikeRaid } from "./raid-orders";
import { researchRank } from "./troop-ranks";
import { geneOrder, isGeneOrder } from "./gene-grid";
import { heroOrder, isHeroOrder } from "./hero-orders";
import type { HeroOrder } from "./hero-orders";
import type { GeneOrder } from "./gene-grid";
import { migrate, startMove, waitsForMove } from "./moves";
import type { MoveContext } from "./moves";

type Outcome =
  | { readonly state: PlayerState; readonly events: readonly GameEvent[] }
  | { readonly error: OrderErrorCode; readonly missing?: readonly OrganelleNeed[] };

function harvest(state: PlayerState, taps: number): Outcome {
  const interval = BALANCE.tap.minIntervalMs;
  const burst = BALANCE.tap.burst;
  // Le budget de touchers se remplit avec le temps, jusqu'à `burst`.
  const budgetStart = Math.max(state.tapBudgetAt, state.now - burst * interval);
  const allowed = Math.min(taps, Math.floor((state.now - budgetStart) / interval));
  if (allowed <= 0) return { error: "tooFast" };
  const room = capacity(state, "sugar") - state.resources.sugar;
  if (room <= 0) return { error: "storageFull" };
  const amount = Math.min(room, allowed * tapYield());
  return {
    state: {
      ...state,
      tapBudgetAt: budgetStart + allowed * interval,
      resources: { ...state.resources, sugar: state.resources.sugar + amount },
      counters: { ...state.counters, harvests: state.counters.harvests + allowed },
    },
    events: [{ type: "harvested", at: state.now, amount }],
  };
}

function spyRival(state: PlayerState, rivalId: string, context?: VersusContext): Outcome {
  const rival = reachableRivals(state).find((entry) => entry.id === rivalId);
  if (rival === undefined) return { error: "unknownRival" };
  if (isAlly(state, rival)) return { error: "ally" };
  // Une espèce humaine : le serveur donne sa vraie partie, l'appareil prévoit.
  if (rival.human) return spyHuman(state, rival, context?.opponent);
  return spyOn(state, rival, seasonDay(state, state.now));
}

/**
 * Les ordres que `execute` reçoit : le déplacement passe par `moves.ts`, la fourche par `paths.ts`,
 * la recherche d'un rang par `troop-ranks.ts`, les gènes par `gene-grid.ts`.
 */
type CellOrder = Exclude<
  Order,
  | GeneOrder
  | HeroOrder
  | { readonly type: "moveCell" | "choosePath" | "undoStart" | "researchRank" }
>;

/** Où va un ordre : se déplacer, prendre une branche, annuler, un rang, des gènes, ou le reste. */
function dispatch(
  state: PlayerState,
  order: Order,
  context?: VersusContext & MoveContext,
): Outcome {
  if (order.type === "moveCell") return startMove(state, order, context?.underAttack === true);
  if (order.type === "choosePath") return choosePath(state, order.path);
  if (order.type === "undoStart") return undoStart(state, order.target);
  if (order.type === "researchRank") return researchRank(state);
  if (isGeneOrder(order)) return geneOrder(state, order);
  if (isHeroOrder(order)) return heroOrder(state, order);
  return execute(state, order, context);
}

function execute(state: PlayerState, order: CellOrder, context?: VersusContext): Outcome {
  if (isSettingOrder(order)) return settingOrder(state, order);
  switch (order.type) {
    case "harvest":
      return harvest(state, order.taps);
    case "build":
      return build(state, order.organelle);
    case "upgrade":
      return upgrade(state, order.organelle);
    case "unqueue":
      return unqueue(state);
    case "sendExpedition":
      return sendExpedition(state, order.place);
    case "cancelExpedition":
      return cancelExpedition(state, order.target);
    case "trainTroop":
      return trainTroop(state, order.troop, order.count);
    case "sendHunt":
      return sendHunt(state, order.prey, order.party);
    case "strikeHunt":
      return strikeHunt(state, order.target);
    case "cancelHunt":
      return cancelHunt(state, order.target);
    case "claimQuest":
      return claimQuest(state, order.index);
    case "spyRival":
      return spyRival(state, order.rival, context);
    case "sendRaid":
      return sendRaid(state, order.rival, order.party, context);
    case "reinforceAlly":
      return reinforceAlly(state, order.attack, order.slot, order.party, context);
    case "voteLeader":
      return voteLeader(state, order.slot);
    case "declareWar":
      return declareWar(state, order.banner);
    case "makePeace":
      return makePeace(state, order.banner);
    case "strikeRaid":
      return strikeRaid(state, order.target);
    case "cancelRaid":
      return cancelRaid(state, order.target);
    case "research":
      return research(state, order.evolution);
    case "gather":
      return gather(state, order.deposit);
    case "migrate":
      return migrate(state);
    case "huntPredator":
      return huntPredator(state, order.predator, order.party);
    case "tamePredator":
      return tamePredator(state, order.predator, order.party);
    case "shareGene":
      return shareGene(state, order.family);
    case "releaseCompanion":
      return releaseCompanion(state);
    case "huntLeviathan":
      return huntLeviathan(state, order.event, order.party);
    case "useBoost":
      return useBoost(state, order.target);
    case "leaveWater":
      return leaveWater(state);
    case "drill":
      return drill(state, order.power);
    case "openReward":
    case "claimTutorial":
      return rewardOrder(state, order);
    case "joinAlliance":
    case "donate":
    case "recommend":
    case "helpAllies":
    case "askHelp":
    case "claimGift":
    case "buyAlliance":
      return allianceOrder(state, order);
  }
}

/**
 * Applique un ordre à l'instant `now`.
 * L'état reçu n'est jamais modifié. En cas de refus, rien ne change.
 * `context` : ce que seul le serveur sait d'un autre humain (sa partie, l'attaque visée), ou
 * d'une attaque qui vise le joueur.
 */
export function applyOrder(
  state: PlayerState,
  order: Order,
  now: number,
  context?: VersusContext & MoveContext & PreviewContext,
): OrderResult {
  if (!Number.isSafeInteger(now) || now < state.now) return { ok: false, error: "timeBackwards" };
  const before = advance(state, now);
  const opened = orderTier(order.type) <= before.state.tier || previewed(order.type, context);
  if (!opened) return { ok: false, error: "locked" };
  // Passé le palier, la mécanique demande encore son bâtiment, le Noyau sa rotation (ADR 0104) :
  // le refus dit ce qui manque.
  const missing = orderMissing(before.state, order);
  if (missing.length > 0) return { ok: false, error: "needsOrganelle", missing };
  // Pendant un trajet, aucune cellule ne sort, et on ne remonte pas.
  if (waitsForMove(before.state, order.type)) return { ok: false, error: "moving" };
  const executed = dispatch(before.state, order, context);
  if ("error" in executed) return { ok: false, ...executed };
  // Un chantier lancé dans une alliance : l'aide part toute seule.
  const helped = autoHelp(executed.state, now);
  const outcome = { state: helped.state, events: [...executed.events, ...helped.events] };
  // Une expédition rappelée tout près de la cellule peut rentrer dans la même milliseconde.
  const after = advance(
    trackReports(
      trackFights(trackQuests(outcome.state, outcome.events), outcome.events),
      outcome.events,
    ),
    now,
  );
  return {
    ok: true,
    state: after.state,
    events: [...before.events, ...outcome.events, ...after.events],
  };
}
