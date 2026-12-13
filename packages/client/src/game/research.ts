/**
 * L'onglet Évoluer (ADR 0062) : tout ce qui fait évoluer l'organisme, rangé au même endroit.
 * Chaque rubrique suit la table de déblocage : elle n'existe qu'à partir de son palier.
 */
import type { PlayerState } from "@o27/core";
import type { TextKey } from "@o27/data";
import { isVisible } from "./unlock";

/** Les évolutions du Noyau, la recherche militaire, les gènes, le compagnon. */
export type ResearchPart = "cell" | "troops" | "genes" | "companion";

/** Les rubriques ouvertes à ce palier, dans l'ordre où on les montre. Aucune : pas d'onglet. */
export function researchParts(tier: number): ResearchPart[] {
  const parts: ResearchPart[] = [];
  if (isVisible("evolutions", tier)) parts.push("cell");
  if (isVisible("militaryResearch", tier)) parts.push("troops");
  // On achète des mutations dès que l'on chasse : les protéines les paient.
  if (isVisible("hunt", tier)) parts.push("genes");
  if (isVisible("companion", tier)) parts.push("companion");
  return parts;
}

/**
 * La phrase d'aide d'une rubrique, repliée derrière un « ? » en tête de page (demande du
 * propriétaire, 13/12/2026) : la règle qui s'explique une fois, pas à chaque visite. Ce qui
 * manque pour agir (construire le Noyau) n'est pas une aide : il reste écrit dans la page.
 */
export function researchHelp(
  part: ResearchPart,
  state: PlayerState,
  families: boolean,
): TextKey | null {
  switch (part) {
    case "cell":
      return state.organelles.nucleus > 0 ? "research.cell.text" : null;
    case "genes":
      return families ? "research.genes.families" : "research.genes.text";
    case "companion":
      return "companion.text";
    case "troops":
      return null;
  }
}
