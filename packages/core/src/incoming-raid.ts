/**
 * L'attaque annoncée, vue de l'extérieur (ADR 0105) : quand le moteur l'annonce, et ce que
 * l'interface en montre (qui vient, d'où, quand il arrive, où en est son groupe).
 */
import { playerCell } from "./ocean";
import { warningMinutes } from "./paths";
import { slotOf } from "./places";
import { attackWarning } from "./protection";
import { rivalName } from "./rivals";
import type { OrganismName } from "./specimen";
import type { IncomingRaid, OceanCell, PlayerState } from "./types";

/** Vrai si l'annonce gardée est celle de l'attaque prévue. */
function current(state: PlayerState): IncomingRaid | null {
  const plan = state.incoming;
  return plan !== null && plan.arrivesAt === state.nextRaidAt ? plan : null;
}

/**
 * L'instant où le moteur annonce l'attaque prévue : quand le joueur commence à en être prévenu
 * (plus tôt avec l'Œil des 27 chemins), jamais avant l'instant présent. Jamais, si elle est déjà
 * annoncée ou si rien n'est prévu.
 */
export function announceDue(state: PlayerState): number {
  const arrivesAt = state.nextRaidAt;
  if (arrivesAt === null || current(state) !== null) return Number.POSITIVE_INFINITY;
  return Math.min(arrivesAt, Math.max(state.now, arrivesAt - warningMinutes(state) * 60_000));
}

/** L'attaque qui approche, telle que l'interface la montre. */
export interface IncomingView {
  /** L'identifiant du rival, et son nom. */
  readonly rival: string;
  readonly name: OrganismName;
  /**
   * La case de l'océan d'où son groupe est parti, et celle où il va : la cellule du joueur.
   * `null` pour un voisin de la goutte, avant l'océan : sa case n'est pas une case de l'océan.
   */
  readonly from: OceanCell | null;
  readonly to: OceanCell;
  readonly departsAt: number;
  readonly arrivesAt: number;
  /** Où en est son groupe sur l'océan à l'instant demandé, en ligne droite ; `null` sans `from`. */
  readonly at: { readonly x: number; readonly y: number } | null;
  /** La part du trajet faite, de 0 (au départ) à 1 (arrivé). */
  readonly progress: number;
}

/**
 * L'attaque annoncée, si le joueur en est prévenu (la bande du haut est là) : qui vient, d'où,
 * quand, et où en est son groupe à l'instant `at` (par défaut, celui de l'état). Rien sinon :
 * pas d'attaque prévue, pas encore annoncée, ou prévue pendant sa nuit.
 */
export function incomingRaid(state: PlayerState, at: number = state.now): IncomingView | null {
  const plan = current(state);
  if (plan === null || attackWarning(state) !== plan.arrivesAt) return null;
  const to = playerCell(state);
  const span = plan.arrivesAt - plan.departsAt;
  const progress = span <= 0 ? 1 : Math.min(1, Math.max(0, (at - plan.departsAt) / span));
  // Un organisme de l'océan (« o:12 ») part d'une case de l'océan ; un voisin de la goutte, non.
  const from = slotOf(plan.rival) === null ? null : plan.from;
  return {
    rival: plan.rival,
    name: rivalName(state, plan.rival, 0),
    from,
    to,
    departsAt: plan.departsAt,
    arrivesAt: plan.arrivesAt,
    at:
      from === null
        ? null
        : { x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress },
    progress,
  };
}
