/**
 * Les réglages que le joueur choisit pour sa partie : le mode absent, l'heure de la nuit, la
 * récolte automatique, le pigment de sa cellule. Ils ne coûtent rien et ne touchent à aucune
 * ressource.
 */
import type { PigmentId, Portrait } from "@o27/data";
import { choosePortrait } from "./portrait";
import { raidsBackAt } from "./sorties";
import { goAway, setNight } from "./protection";
import type { OrderErrorCode, PlayerState, Step } from "./types";

type Outcome = Step | { readonly error: OrderErrorCode };

export type SettingOrder =
  | { readonly type: "goAway" }
  | { readonly type: "setNight"; readonly minute: number }
  | { readonly type: "setAutoHarvest"; readonly on: boolean }
  | { readonly type: "choosePigment"; readonly pigment: PigmentId }
  | ({ readonly type: "choosePortrait" } & Portrait);

/** Passer en mode absent. Impossible avec un groupe parti attaquer, ou trop tôt après le précédent. */
function startAway(state: PlayerState): Outcome {
  if (raidsBackAt(state) !== null) return { error: "busy" };
  if (state.awayReadyAt > state.now) return { error: "awayResting" };
  return { state: goAway(state, state.now), events: [] };
}

function chooseNight(state: PlayerState, minute: number): Outcome {
  if (state.nightReadyAt > state.now) return { error: "nightResting" };
  return { state: setNight(state, minute, state.now), events: [] };
}

const SETTING_TYPES: readonly string[] = [
  "goAway",
  "setNight",
  "setAutoHarvest",
  "choosePigment",
  "choosePortrait",
] satisfies readonly SettingOrder["type"][];

/** Un ordre de réglage : il passe par `settingOrder`. */
export function isSettingOrder<T extends { readonly type: string }>(
  order: T,
): order is Extract<T, SettingOrder> {
  return SETTING_TYPES.includes(order.type);
}

export function settingOrder(state: PlayerState, order: SettingOrder): Outcome {
  switch (order.type) {
    case "goAway":
      return startAway(state);
    case "setNight":
      return chooseNight(state, order.minute);
    case "setAutoHarvest":
      return { state: { ...state, autoHarvest: order.on }, events: [] };
    // Gratuit, quand on veut, autant de fois qu'on veut (ADR 0075).
    case "choosePigment":
      return { state: { ...state, pigment: order.pigment }, events: [] };
    case "choosePortrait":
      return choosePortrait(state, order);
  }
}
