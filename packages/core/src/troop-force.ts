/**
 * La force de toutes les cellules filles, telle que la tête du Centrosome la montre (ADR 0131) :
 * celles qui vivent, à la maison comme en sortie (chasse, attaque, renforts chez un allié), sans
 * celles qui vont naître ni celles tombées au combat ; leur attaque et leur défense mises
 * ensemble. Le moteur fait les sommes : l'écran ne fait que les écrire (règle F-01).
 */
import { BALANCE, TROOP_IDS } from "@o27/data";
import { partyDefense } from "./battle";
import { partyOf, partySize } from "./hunt";
import type { Party } from "./hunt";
import type { PlayerState } from "./types";

export interface TroopForce {
  /** Combien de cellules filles vivent. */
  readonly count: number;
  /** Leur attaque à toutes, sans le bonus contre une sorte de proie. */
  readonly attack: number;
  /** Leur défense à toutes, sans contre de branche. */
  readonly defense: number;
}

/** Les cellules filles vivantes, sorte par sorte : à la maison, et en sortie moins les pertes. */
export function aliveParty(state: PlayerState): Party {
  const alive = partyOf(state.troops);
  const away = [
    ...[state.hunt, state.raid].map((sortie) =>
      sortie === null ? null : { party: sortie.party, losses: sortie.outcome?.losses },
    ),
    state.escort === null ? null : { party: state.escort.party, losses: state.escort.losses },
  ];
  for (const sortie of away) {
    if (sortie === null) continue;
    for (const id of TROOP_IDS) alive[id] += sortie.party[id] - (sortie.losses?.[id] ?? 0);
  }
  return alive;
}

export function troopForce(state: PlayerState): TroopForce {
  const alive = aliveParty(state);
  return {
    count: partySize(alive),
    attack: TROOP_IDS.reduce((sum, id) => sum + alive[id] * BALANCE.troops[id].power, 0),
    defense: partyDefense(alive),
  };
}
