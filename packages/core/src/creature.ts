/** L'apparence de la créature d'un joueur : ce que l'interface dessine. */
import { BALANCE, ORGANELLE_IDS, PIGMENT_HUES } from "@o27/data";
import type { TraitId } from "@o27/data";
import { createRng } from "./rng";
import type { PlayerState } from "./types";

export interface Creature {
  /** Teinte de ce joueur, de 0 à 359 : celle de son pigment, ou tirée de sa graine. */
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
  // Le tirage de la teinte a lieu même avec un pigment : les taches gardent leur nombre.
  const drawn = rng.int(360);
  return {
    hue: state.pigment === null ? drawn : PIGMENT_HUES[state.pigment],
    pigmentSpots: 2 + rng.int(5),
    traits: state.mutations.map((id) => BALANCE.mutations[id].trait),
    size: ORGANELLE_IDS.reduce((sum, id) => sum + state.organelles[id], 0),
  };
}
