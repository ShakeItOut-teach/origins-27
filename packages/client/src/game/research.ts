/**
 * Les rubriques d'évolution (ADR 0062, ADR 0134) : Évolutions, Troupes et Gènes sous la lame de
 * l'onglet Cellule.
 * Chaque rubrique suit la table de déblocage : elle n'existe qu'à partir de son palier.
 */
import { genomeLevel } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Gesture, TextKey } from "@o27/data";
import { isVisible } from "./unlock";

/** Les évolutions du Plasmide, la recherche militaire, les gènes. */
export type ResearchPart = "cell" | "troops" | "genes";

/** Les rubriques ouvertes à ce palier, dans l'ordre où on les montre. Aucune : pas d'onglet. */
export function researchParts(tier: number): ResearchPart[] {
  const parts: ResearchPart[] = [];
  if (isVisible("evolutions", tier)) parts.push("cell");
  if (isVisible("militaryResearch", tier)) parts.push("troops");
  if (isVisible("mutationChoice", tier)) parts.push("genes");
  return parts;
}

/** Le geste compté quand on ouvre une aide repliée : un par aide (règle C-17, ADR 0097). */
export type FoldHelpGesture = Extract<Gesture, `foldHelp${string}`>;

/**
 * L'aide d'une rubrique : la phrase repliée derrière son « ? », et le geste compté à chaque
 * ouverture, pour savoir quelle règle reste obscure.
 */
export interface ResearchHelp {
  readonly text: TextKey;
  readonly gesture: FoldHelpGesture;
}

/**
 * La phrase d'aide d'une rubrique, repliée derrière un « ? » en tête de page (demande du
 * propriétaire, 13/12/2026) : la règle qui s'explique une fois, pas à chaque visite. Ce qui
 * manque pour agir (bâtir le Plasmide) n'est pas une aide : il reste écrit dans la page.
 */
export function researchHelp(
  part: ResearchPart,
  state: PlayerState,
  families: boolean,
): ResearchHelp | null {
  switch (part) {
    case "cell":
      return genomeLevel(state) > 0
        ? { text: "research.cell.text", gesture: "foldHelpCell" }
        : null;
    case "genes":
      return families
        ? { text: "research.genes.families", gesture: "foldHelpFamilies" }
        : { text: "research.genes.text", gesture: "foldHelpGenes" };
    case "troops":
      return null;
  }
}
