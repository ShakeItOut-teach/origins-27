/**
 * Ce qu'abrite chaque bâtiment, et l'onglet qui l'accueille (ADR 0104, décision 3A) : toucher
 * un bâtiment dans la cellule devient un autre chemin vers ce que contiennent les onglets. Seuls
 * les onglets et rubriques déjà ouverts sont proposés (complexité progressive).
 */
import type { OrganelleId, TextKey } from "@o27/data";
import { noteGesture } from "./gestures";
import { settlePlace } from "./tabs";
import type { ResearchPart } from "./research";
import type { Place, Rubric, Tab, TabsContext } from "./tabs";

/** Une maison : un onglet, et sa rubrique quand l'onglet en a plusieurs à viser. */
type Home = readonly [Tab, Rubric | null];

/** La table de l'ADR 0104 : le Noyau, la Centrale, la Fabrique et le Centrosome n'ont que leur fiche. */
const HOMES: Readonly<Record<OrganelleId, readonly Home[]>> = {
  nucleus: [],
  mitochondrion: [],
  ribosome: [],
  nursery: [],
  vacuole: [["quests", "stock"]],
  cilia: [["map", null]],
  golgi: [["map", null]],
  lysosome: [["map", null]],
  wall: [["rivals", "defense"]],
  receptor: [["rivals", "rivals"]],
  reticulum: [["evolve", "troops"]],
  plasmid: [
    ["evolve", "cell"],
    ["evolve", "genes"],
  ],
  symbiosome: [["evolve", "companion"]],
  junctions: [["alliance", null]],
};

const RESEARCH_PARTS: readonly string[] = [
  "cell",
  "troops",
  "genes",
  "companion",
] satisfies ResearchPart[];
const isResearchPart = (rubric: Rubric): rubric is ResearchPart => RESEARCH_PARTS.includes(rubric);

/** Un chemin de la fiche vers un onglet : où il mène, et son nom. */
export interface HomeLink {
  readonly place: Place;
  readonly name: TextKey;
}

/** Le nom du chemin : la page de l'onglet Évoluer dit son titre, plus clair que sa rubrique. */
function homeName(tab: Tab, rubric: Rubric | null): TextKey {
  if (rubric === null) return `tab.${tab}`;
  if (tab === "evolve" && isResearchPart(rubric)) return `research.title.${rubric}`;
  return `rub.${rubric}`;
}

/** Les chemins ouverts depuis la fiche de ce bâtiment, pour ce joueur. */
export function buildingHomes(id: OrganelleId, context: TabsContext): HomeLink[] {
  return HOMES[id].flatMap(([tab, rubric]) => {
    const shown = settlePlace({ tab, rubric }, context);
    const reached = shown.tab === tab && (rubric === null || shown.rubric === rubric);
    if (!reached) return [];
    const name = homeName(tab, rubric);
    return [{ place: rubric === null ? { tab, rubric: null } : shown, name }];
  });
}

/** Un lien « On y trouve » touché : il est compté (règle C-17), puis mène à l’onglet. */
export function followHome(place: Place, onGo: (place: Place) => void): void {
  noteGesture("buildingHomeLink");
  onGo(place);
}
