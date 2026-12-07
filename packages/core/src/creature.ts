/** L'apparence de la créature d'un joueur : ce que l'interface dessine. */
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import type { TraitId } from "@o27/data";
import { createRng } from "./rng";
import type { PlayerState } from "./types";

export interface Creature {
  /** Teinte propre à ce joueur, de 0 à 359. */
  readonly hue: number;
  /** Nombre de taches de pigment, propre à ce joueur. */
  readonly pigmentSpots: number;
  /** Traits visibles, dans l'ordre où les mutations ont été choisies. */
  readonly traits: readonly TraitId[];
  /** Taille : somme des niveaux d'organites. */
  readonly size: number;
}

/** Ce que l'interface doit dessiner. Deux joueurs n'ont jamais tout à fait la même créature. */
export function describeCreature(state: PlayerState): Creature {
  const rng = createRng(state.seed);
  return {
    hue: rng.int(360),
    pigmentSpots: 2 + rng.int(5),
    traits: state.mutations.map((id) => BALANCE.mutations[id].trait),
    size: ORGANELLE_IDS.reduce((sum, id) => sum + state.organelles[id], 0),
  };
}
