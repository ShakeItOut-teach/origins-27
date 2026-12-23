/**
 * Le médaillon qu'on avait touché dans chaque arbre de la recherche (ADR 0067) : en revenant
 * dans la rubrique, sa fiche est de nouveau ouverte, là où l'on lisait. Le souvenir dure le
 * temps de la visite.
 */
import { useState } from "react";

/** Les trois arbres des rubriques d'évolution, sous la lame (ADR 0134). */
export type TreeName = "evolutions" | "drills" | "genes";

const chosen = new Map<TreeName, string>();

/** Le médaillon touché en dernier dans cet arbre, ou rien. */
export function chosenIn(tree: TreeName): string | null {
  return chosen.get(tree) ?? null;
}

/** Retient le médaillon touché dans cet arbre. */
export function choose(tree: TreeName, id: string): void {
  chosen.set(tree, id);
}

export function forget(tree: TreeName): void {
  chosen.delete(tree);
}

/** Le médaillon touché dans cet arbre, retenu d'une visite de la rubrique à l'autre. */
export function useTreeChoice(tree: TreeName): [string | null, (id: string) => void] {
  const [touched, setTouched] = useState(() => chosenIn(tree));
  return [
    touched,
    (id) => {
      choose(tree, id);
      setTouched(id);
    },
  ];
}
