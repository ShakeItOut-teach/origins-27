import type { GeneRowOffer, PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { MutationId } from "@o27/data";
import { factIcons, legendOf, line } from "./facts";
import type { Fact, LegendEntry } from "./facts";
import type { GeneCell, GeneRow } from "./geneGrid";
import { shownResources } from "./priceIcons";
import { effectLine, statSteps } from "./researchTree";
import { STAT_WORDS, bonusFact } from "./statFacts";
import { translate } from "./text";
import type { Lang } from "./text";

export function geneEffectFact(lang: Lang, id: MutationId): Fact {
  const { stat, percent } = BALANCE.mutations[id];
  return bonusFact(lang, stat, percent);
}

export function geneFloorText(state: PlayerState, lang: Lang, id: MutationId): string | null {
  const { stat } = BALANCE.mutations[id];
  const steps = statSteps(state, { ...state, mutations: [...state.mutations, id] }, stat);
  if (steps.next > BALANCE.modifierFloorPercent) return null;
  return steps.still ? translate(lang, "genes.detail.floor") : effectLine(lang, stat, steps);
}

export function showsEffect(cell: Pick<GeneCell, "look">): boolean {
  return cell.look !== "locked" && cell.look !== "discarded";
}

export function genesLegend(
  lang: Lang,
  grid: readonly GeneRow[],
  shown: MutationId | null,
  offer: GeneRowOffer | null,
): LegendEntry[] {
  const seen = grid
    .flatMap((row) => row.cells)
    .filter((cell) => showsEffect(cell) || (cell.id === shown && cell.look !== "locked"))
    .map((cell) => geneEffectFact(lang, cell.id));
  const price = offer === null ? [] : shownResources(offer.price, true).map((id) => line(id));
  return legendOf(lang, [...factIcons(seen), ...price], undefined, STAT_WORDS);
}
