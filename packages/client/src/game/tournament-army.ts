/**
 * Ce qui est entré au tournoi avec l'APEX, figé à la fermeture, tel que le chemin `tournoi` le rend
 * au joueur seul (ADR 0116 ; spécification du tournoi, partie 11) : sa lignée, ses cellules filles
 * par sorte, et son compagnon avec sa forme. Relu champ par champ (règle C-01) : une valeur abîmée
 * rend le tout illisible, pour ne jamais dessiner une moitié.
 */
import type { ApexArmy, ArmyCell, CompanionForm } from "@o27/core";
import { APEX_LINEAGES, GENE_FAMILIES, TROOP_IDS } from "@o27/data";
import type { GeneFamily } from "@o27/data";
import { isRecord } from "./read";

const isPositive = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0;

/** Une famille de gènes, `null` permise ; `undefined` si la valeur n'en est pas une. */
function family(value: unknown): GeneFamily | null | undefined {
  if (value === null) return null;
  return GENE_FAMILIES.find((one) => one === value);
}

function readForm(value: unknown): CompanionForm | null | undefined {
  if (value === null) return null;
  if (!isRecord(value) || typeof value.pure !== "boolean") return undefined;
  const { stage } = value;
  const first = family(value.family);
  const second = family(value.second);
  if ((stage !== 0 && stage !== 1 && stage !== 2) || first === undefined || second === undefined) {
    return undefined;
  }
  return { stage, family: first, second, pure: value.pure };
}

function readCompanion(value: unknown): ApexArmy["companion"] | undefined {
  if (value === null) return null;
  if (!isRecord(value)) return undefined;
  const form = readForm(value.form);
  return form === undefined ? undefined : { form };
}

function readCell(value: unknown): ArmyCell | null {
  if (!isRecord(value)) return null;
  const troop = TROOP_IDS.find((one) => one === value.troop);
  const { rank, count } = value;
  return troop === undefined || !isPositive(rank) || !isPositive(count)
    ? null
    : { troop, rank, count };
}

/** Ce qui est entré au tournoi ; `null` si le joueur n'est pas APEX, ou si la valeur est abîmée. */
export function readApexArmy(value: unknown): ApexArmy | null {
  if (!isRecord(value) || !Array.isArray(value.cells)) return null;
  const lineage = APEX_LINEAGES.find((one) => one === value.lineage);
  const list: readonly unknown[] = value.cells;
  const cells = list.map(readCell);
  const companion = readCompanion(value.companion);
  if (lineage === undefined || companion === undefined || cells.includes(null)) return null;
  return { lineage, cells: cells.filter((cell) => cell !== null), companion };
}
