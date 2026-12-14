/**
 * Les mutations : celle que le palier 2 offre, et celles que l'on achète au Plasmide (sorties de
 * apply.ts, au-dessus du plafond de lignes). Chaque niveau du Plasmide au-delà du premier fait
 * baisser le prix (ADR 0104).
 */
import { BALANCE } from "@o27/data";
import type { MutationId } from "@o27/data";
import { mutationCostPercent } from "./buildings";
import { MICRO } from "./types";
import type { GameEvent, OrderErrorCode, PlayerState } from "./types";
import { drawMutationOffer, mutationPool } from "./unlock";

type Outcome =
  | { readonly state: PlayerState; readonly events: readonly GameEvent[] }
  | { readonly error: OrderErrorCode };

/** Prendre une des mutations offertes : elle ne demande aucun bâtiment (tutoriel du palier 2). */
export function chooseMutation(state: PlayerState, mutation: MutationId): Outcome {
  if (state.mutationOffer === null) return { error: "noOffer" };
  if (!state.mutationOffer.includes(mutation)) return { error: "notInOffer" };
  return {
    state: {
      ...state,
      mutationOffer: null,
      mutations: [...state.mutations, mutation],
      counters: { ...state.counters, mutationsChosen: state.counters.mutationsChosen + 1 },
    },
    events: [{ type: "mutationChosen", at: state.now, mutation }],
  };
}

/** Prix en protéines de la prochaine mutation, en millionièmes d'unité. */
export function nextMutationPrice(state: PlayerState): number {
  const prices = BALANCE.mutationPrices;
  const bought = Math.max(0, state.counters.mutationsChosen - 1);
  const base = (prices[Math.min(bought, prices.length - 1)] ?? 0) * MICRO;
  return Math.floor((base * (100 + mutationCostPercent(state))) / 100);
}

export function buyMutation(state: PlayerState): Outcome {
  if (state.mutationOffer !== null) return { error: "offerPending" };
  if (mutationPool(state).length === 0) return { error: "noMoreMutations" };
  const price = nextMutationPrice(state);
  if (state.resources.proteins < price) return { error: "insufficient" };
  const offer = drawMutationOffer(
    { ...state, resources: { ...state.resources, proteins: state.resources.proteins - price } },
    state.now,
  );
  return {
    state: offer.state,
    events: [{ type: "mutationBought", at: state.now, price }, ...offer.events],
  };
}
