/** Ce que la cellule produit et ce que ses cellules filles mangent ; les naissances et la famine. */
import { BALANCE, RESOURCE_IDS, TROOP_IDS } from "@o27/data";
import { crisisRate } from "./crisis";
import { partySize, trainMs, upkeepRate } from "./hunt";
import { capacity, productionRate } from "./stats";
import type { PlayerState, Step } from "./types";

/** Ce que la cellule produit vraiment : la production, une fois la crise de saison comptée. */
export function made(state: PlayerState, id: "sugar" | "bricks" | "proteins"): number {
  return crisisRate(state, productionRate(state, id));
}

/** Produit jusqu'à l'instant `to`, sans dépasser le stockage. */
export function produce(state: PlayerState, to: number): PlayerState {
  const elapsed = to - state.now;
  if (elapsed === 0) return state;
  const resources = { ...state.resources };
  for (const id of RESOURCE_IDS) {
    const current = state.resources[id];
    // Les cellules filles se nourrissent de sucre : la production peut devenir une dépense.
    const rate = made(state, id) - (id === "sugar" ? upkeepRate(state) : 0);
    resources[id] =
      rate >= 0
        ? // Un stock déjà au-dessus du plafond n'est jamais réduit.
          Math.max(current, Math.min(capacity(state, id), current + rate * elapsed))
        : Math.max(0, current + rate * elapsed);
  }
  return { ...state, now: to, resources };
}

/**
 * Instant de la prochaine vague de famine : le premier multiple de l'intervalle après que la
 * réserve de sucre s'est vidée. Jamais, si la production suffit ou s'il n'y a personne à la
 * maison. Entre la réserve vide et la vague, le joueur a le temps de réagir.
 */
export function hungerAt(state: PlayerState): number {
  // Personne à la maison : personne ne peut mourir de faim. On le vérifie d'abord, c'est le cas le plus courant.
  if (partySize(state.troops) === 0) return Number.POSITIVE_INFINITY;
  const rate = made(state, "sugar") - upkeepRate(state);
  if (rate >= 0) return Number.POSITIVE_INFINITY;
  const emptyAt = state.now + Math.ceil(state.resources.sugar / -rate);
  const wave = BALANCE.troopUpkeep.famineSeconds * 1000;
  return (Math.floor(emptyAt / wave) + 1) * wave;
}

/**
 * Une vague de famine : la réserve est vide et la cellule ne peut plus nourrir tout le monde.
 * Une part des cellules filles à la maison meurt, jamais plus qu'il n'en faut pour que la
 * production suffise de nouveau. Les plus nombreuses partent d'abord.
 */
export function starve(state: PlayerState, at: number): Step {
  const data = BALANCE.troopUpkeep;
  const deficit = upkeepRate(state) - made(state, "sugar");
  const troops: Record<(typeof TROOP_IDS)[number], number> = { ...state.troops };
  const home = partySize(troops);
  const count = Math.min(
    home,
    Math.ceil(deficit / data.milliPerSecond),
    Math.max(1, Math.ceil((home * data.faminePercent) / 100)),
  );
  for (let left = count; left > 0; left--) {
    let biggest: (typeof TROOP_IDS)[number] = "hunter";
    for (const id of TROOP_IDS) if (troops[id] > troops[biggest]) biggest = id;
    troops[biggest] -= 1;
  }
  return {
    state: { ...state, troops },
    events: count > 0 ? [{ type: "troopsStarved", at, count }] : [],
  };
}

/** Une cellule fille vient de naître ; la suivante, s'il y en a, commence aussitôt. */
export function born(state: PlayerState): Step {
  const training = state.training;
  if (training === null) return { state, events: [] };
  return {
    state: {
      ...state,
      troops: { ...state.troops, [training.troop]: state.troops[training.troop] + 1 },
      training:
        training.remaining <= 1
          ? null
          : {
              ...training,
              remaining: training.remaining - 1,
              nextAt: training.nextAt + trainMs(state, training.troop),
            },
    },
    events: [{ type: "troopBorn", at: training.nextAt, troop: training.troop }],
  };
}
