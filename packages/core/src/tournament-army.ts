/**
 * L'armée figée d'un APEX, telle que l'écran du tournoi la dessine (ADR 0116 : « quand un APEX est
 * dans l'armée, les cellules filles deviennent 2x plus petites ») : sa lignée, ses cellules filles
 * par sorte, avec leur rang et leur nombre, et son héros avec sa forme. Rien d'autre : ni force,
 * ni bonus, ni branches, ni place, ni instant. Le serveur ne la rend qu'à l'APEX lui-même (B-18).
 */
import { BALANCE, TROOP_IDS } from "@o27/data";
import type { ApexLineage, TroopId } from "@o27/data";
import type { CompanionForm } from "./companion";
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
  /**
   * Son héros (le compagnon) ; `null` sans compagnon. `form` : nulle dans une entrée d'avant qui ne
   * la garde pas.
   */
  readonly companion: { readonly form: CompanionForm | null } | null;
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
    companion: entry.hero === null ? null : { form: entry.heroForm ?? null },
  };
}
