import { BALANCE } from "@o27/data";
import type { MutationId } from "@o27/data";
import { factIcons, legendOf } from "./facts";
import type { Fact, LegendEntry, LegendWords } from "./facts";
import type { GeneCell, GeneRow } from "./geneGrid";
import { effectLine, signedPercent } from "./researchTree";
import { statFact } from "./statFacts";
import type { Lang } from "./text";

const GENE_WORDS: LegendWords = { harvest: "stat.gather" };

export function geneEffectFact(lang: Lang, id: MutationId): Fact {
  const { stat, percent } = BALANCE.mutations[id];
  const label = effectLine(lang, stat, { now: percent, next: null });
  return statFact(label, stat, signedPercent(lang, percent));
}

export function showsEffect(cell: Pick<GeneCell, "look">): boolean {
  return cell.look !== "locked" && cell.look !== "discarded";
}

export function genesLegend(
  lang: Lang,
  grid: readonly GeneRow[],
  shown: MutationId | null,
): LegendEntry[] {
  const seen = grid
    .flatMap((row) => row.cells)
    .filter((cell) => showsEffect(cell) || cell.id === shown)
    .map((cell) => geneEffectFact(lang, cell.id));
  return legendOf(lang, factIcons(seen), undefined, GENE_WORDS);
}
