/**
 * Le rival qu'un joueur avisé choisit de piller. Il vise le plus gros butin parmi ceux qu'il
 * pense battre. Sans espionnage, il ne connaît pas leur caractère (ADR 0073) : il les estime
 * comme un organisme moyen, et peut donc tomber sur un défensif mieux gardé que prévu. Celui qui
 * l'a battu une fois, il ne l'attaque plus.
 */
import { foePower, isAlly, raidOffer, reachableRivals, winChance } from "@o27/core";
import type { PlayerState } from "@o27/core";

/** Chances qu'il exige avant d'attaquer, en pourcentage. */
const SURE_PERCENT = 60;

export function raidTarget(
  state: PlayerState,
  now: number,
  lostTo: ReadonlySet<string>,
): string | null {
  let best: { id: string; loot: number } | null = null;
  for (const rival of reachableRivals(state).slice(0, 20)) {
    if (isAlly(state, rival) || lostTo.has(rival.id)) continue;
    if ((state.placeReadyAt[rival.id] ?? 0) > now) continue;
    // L'opportuniste est l'organisme moyen : c'est ce que le joueur suppose sans l'espionner.
    const offer = raidOffer(state, { ...rival, character: "opportunist" }, now);
    const chance = winChance(state.troops, rival.kind, foePower(state, offer.guard));
    const loot = offer.sugar + 2 * offer.bricks + 4 * offer.proteins;
    if (chance >= SURE_PERCENT && (best === null || loot > best.loot)) {
      best = { id: rival.id, loot };
    }
  }
  return best?.id ?? null;
}
