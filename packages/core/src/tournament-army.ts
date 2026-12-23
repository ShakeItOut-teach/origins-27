import { BALANCE, TROOP_IDS } from "@o27/data";
import type { ApexLineage, HeroId, TroopId } from "@o27/data";
import type { TournamentEntry } from "./tournament";

/** Une sorte de cellules filles de l'armée : son rang (celui de `data`) et combien. */
export interface ArmyCell {
  readonly troop: TroopId;
  readonly rank: number;
  readonly count: number;
}

export interface ApexArmy {
  readonly lineage: ApexLineage;
  /** Les sortes présentes, dans l'ordre des sortes ; aucune à zéro. */
  readonly cells: readonly ArmyCell[];
  readonly hero: { readonly id: HeroId | null } | null;
}

/** L'armée à dessiner, depuis l'entrée du tournoi. */
export function apexArmy(entry: TournamentEntry): ApexArmy {
  return {
    lineage: entry.lineage,
    cells: TROOP_IDS.filter((id) => entry.troops[id] > 0).map((id) => ({
      troop: id,
      rank: BALANCE.troops[id].rank,
      count: entry.troops[id],
    })),
    hero: entry.hero === null ? null : { id: entry.heroId ?? null },
  };
}
