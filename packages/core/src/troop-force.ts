/**
 * La force de toutes les cellules filles, telle que la tête du Centrosome la montre (ADR 0131) :
 * celles qui vivent, à la maison comme en sortie (chasse, attaque, renforts chez un allié), sans
 * celles qui vont naître ni celles tombées au combat ; leur attaque et leur défense mises
 * ensemble. Le moteur fait les sommes : l'écran ne fait que les écrire (règle F-01).
 */
import { BALANCE, TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { freeTroops } from "./guards";
import { fallen, groupsOut } from "./sorties";
import type { GroupSortie } from "./sorties";
import { lockedIn } from "./splice-lots";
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

export function groupLeft(group: GroupSortie): Party {
  const left = partyOf();
  for (const id of TROOP_IDS) left[id] = group.party[id] - fallen(group, id);
  return left;
}

export function awayParty(state: PlayerState): Record<TroopId, number> {
  const away = partyOf();
  const groups = groupsOut(state).map(groupLeft);
  const { escort } = state;
  for (const id of TROOP_IDS) {
    for (const left of groups) away[id] += left[id];
    if (escort !== null) away[id] += escort.party[id] - escort.losses[id];
  }
  return away;
}

export function aliveParty(state: PlayerState): Party {
  const alive = awayParty(state);
  for (const id of TROOP_IDS) alive[id] += state.troops[id] + lockedIn(state, id);
  return alive;
}

export type CellsMissing = "none" | "away" | "locked" | "both";

export function cellsMissing(state: PlayerState, asked: Party): CellsMissing {
  const away = awayParty(state);
  const free = freeTroops(state);
  let waits = false;
  let out = false;
  let held = false;
  for (const id of TROOP_IDS) {
    const lack = asked[id] - free[id];
    if (lack <= 0) continue;
    const locked = lockedIn(state, id);
    if (lack > locked + away[id]) return "none";
    waits = true;
    out ||= lack > locked;
    held ||= lack > away[id];
  }
  if (!waits) return "none";
  if (out && held) return "both";
  return held ? "locked" : "away";
}

export function troopForce(state: PlayerState): TroopForce {
  const alive = aliveParty(state);
  return {
    count: partySize(alive),
    attack: TROOP_IDS.reduce((sum, id) => sum + alive[id] * BALANCE.troops[id].power, 0),
    defense: partyDefense(alive),
  };
}
