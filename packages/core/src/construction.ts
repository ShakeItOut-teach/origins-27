/** Bâtir un organite, ou l'améliorer : le chantier part tout de suite, ou attend dans la file. */
import { RESOURCE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { organelleOpen } from "./open-organelles";
import { levelCost, levelDuration, plannedLevel, queueHasRoom, upgradeBlock } from "./stats";
import type { Construction, GameEvent, OrderErrorCode, PlayerState } from "./types";
import { openUndo } from "./undo-window";

interface Works {
  readonly organelle: OrganelleId;
  readonly toLevel: number;
}

export function startedConstruction(state: PlayerState, works: Works, at: number): Construction {
  const durationMs = levelDuration(state, works.organelle, works.toLevel);
  const { organelle, toLevel } = works;
  return { organelle, toLevel, endsAt: at + durationMs, durationMs, helped: false };
}

type Outcome =
  | { readonly state: PlayerState; readonly events: readonly GameEvent[] }
  | { readonly error: OrderErrorCode };

function startConstruction(state: PlayerState, organelle: OrganelleId, toLevel: number): Outcome {
  if (state.construction !== null && !queueHasRoom(state)) return { error: "busy" };
  const cost = levelCost(state, organelle, toLevel);
  if (RESOURCE_IDS.some((id) => state.resources[id] < cost[id])) return { error: "insufficient" };
  if (state.construction !== null) {
    // Un chantier est en cours : celui-ci attend son tour dans la file, payé d'avance.
    return {
      state: {
        ...state,
        resources: {
          ...state.resources,
          sugar: state.resources.sugar - cost.sugar,
          bricks: state.resources.bricks - cost.bricks,
        },
        buildQueue: [
          ...state.buildQueue,
          { organelle, toLevel, paid: { sugar: cost.sugar, bricks: cost.bricks } },
        ],
      },
      events: [{ type: "constructionQueued", at: state.now, organelle, toLevel }],
    };
  }
  const construction = startedConstruction(state, { organelle, toLevel }, state.now);
  const { endsAt } = construction;
  const started: PlayerState = {
    ...state,
    resources: {
      ...state.resources,
      sugar: state.resources.sugar - cost.sugar,
      bricks: state.resources.bricks - cost.bricks,
    },
    construction,
  };
  const paid = { sugar: cost.sugar, bricks: cost.bricks, proteins: 0 };
  return {
    state: openUndo(started, { target: "construction", what: organelle, level: toLevel }, paid),
    events: [{ type: "constructionStarted", at: state.now, organelle, toLevel, endsAt }],
  };
}

export function build(state: PlayerState, organelle: OrganelleId): Outcome {
  if (!organelleOpen(state, organelle)) return { error: "locked" };
  // Déjà bâti, en chantier ou en file : il ne reste qu'à l'améliorer.
  if (plannedLevel(state, organelle) > 0) return { error: "alreadyBuilt" };
  return startConstruction(state, organelle, 1);
}

export function upgrade(state: PlayerState, organelle: OrganelleId): Outcome {
  // On améliore à partir du niveau prévu : chantier en cours et file compris.
  const level = plannedLevel(state, organelle);
  if (!organelleOpen(state, organelle)) return { error: "locked" };
  if (level === 0) return { error: "notBuilt" };
  // Plus haut rang (la mer, puis la terre ferme), puis le Noyau qui commande la cellule.
  const blocked = upgradeBlock(state, organelle, level);
  if (blocked !== null) return { error: blocked };
  return startConstruction(state, organelle, level + 1);
}
