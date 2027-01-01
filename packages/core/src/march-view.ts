import { BALANCE, TROOP_IDS } from "@o27/data";
import type { HeroId } from "@o27/data";
import { partyOf, partySize } from "./hunt";
import type { Party } from "./hunt";
import { partyCarry } from "./loot";
import {
  MARCHES,
  marchLeads,
  marchOut,
  marchParties,
  marchPlans,
  plannedLead,
  withLead,
} from "./marches";
import { sortieView } from "./sorties";
import type { SortieView } from "./sorties";
import { withAttackBonus } from "./stats";
import type { PlayerState } from "./types";

export type MarchStatus = "ready" | "short" | "empty" | "out";

export interface MarchView extends MarchForce {
  readonly march: number;
  readonly status: MarchStatus;
  readonly lead: HeroId | null;
  readonly leadAway: HeroId | null;
  readonly party: Party;
  readonly missing: number;
  readonly sortie: SortieView | null;
}

const attackOf = (party: Party): number =>
  TROOP_IDS.reduce((sum, id) => sum + party[id] * BALANCE.troops[id].power, 0);

export interface MarchForce {
  readonly size: number;
  readonly force: number;
  readonly carry: number;
}

export function marchForce(state: PlayerState, lead: HeroId | null, party: Party): MarchForce {
  const led = withLead({ ...state, sorties: [] }, lead);
  return {
    size: partySize(party),
    force: withAttackBonus(led, attackOf(party)),
    carry: partyCarry(led, party),
  };
}

function statusOf(out: boolean, size: number, missing: number): MarchStatus {
  if (out) return "out";
  if (size === 0) return "empty";
  return missing > 0 ? "short" : "ready";
}

export function marchViews(state: PlayerState): readonly MarchView[] {
  const leads = marchLeads(state);
  const parties = marchParties(state);
  const plans = marchPlans(state);
  return MARCHES.map((march) => {
    const gone = marchOut(state, march);
    const party = gone?.party ?? parties[march] ?? partyOf();
    const lead = gone === null ? (leads[march] ?? null) : (gone.leader ?? null);
    const asked = gone === null ? partySize(plans[march]?.party ?? party) : 0;
    const size = partySize(party);
    const missing = Math.max(0, asked - size);
    const planned = state.marches.custom && gone === null ? plannedLead(state, march) : null;
    return {
      march,
      status: statusOf(gone !== null, size, missing),
      lead,
      leadAway: planned === lead ? null : planned,
      party,
      missing,
      ...marchForce(state, lead, party),
      sortie: gone === null ? null : sortieView(gone, state.now),
    };
  });
}
