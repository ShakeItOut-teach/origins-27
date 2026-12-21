/**
 * Ce qui est posé devant devient transparent : on voit ce qui est derrière (le propriétaire, le
 * 21/12/2026 : « mettons un effet de transparence sur ce qui est devant et on voit donc ce qui est
 * derrière »). Sur la coupe (ADR 0143), le nom d'une zone s'efface quand un être passe dessous ;
 * l'astuce du coin, quand un être ou le nom d'une zone passe dessous. Sinon, rien ne change.
 * Chaque élément le dit par un attribut de sens, `data-see` : `being` (une cible, votre cellule,
 * un point ou une pastille de loin), `name` (le nom d'une zone), `tip` (l'astuce).
 */
import { useEffect } from "react";

/** Un rectangle à l'écran, en points. */
export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** Deux rectangles qui se chevauchent (se toucher par un bord ne compte pas). */
export function overlaps(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

/** Ce qui est devant se laisse traverser dès qu'une seule chose est derrière lui. */
export function seeThrough(front: Box, behind: readonly Box[]): boolean {
  return behind.some((box) => overlaps(front, box));
}

/** L'attribut posé sur ce qui se laisse traverser ; la feuille de style le rend transparent. */
export const THROUGH = "data-through";

function boxes(elements: readonly Element[]): Box[] {
  return elements.map((element) => element.getBoundingClientRect());
}

/** Regarde une fois ce qui passe sous les noms des zones et sous l'astuce. */
export function lookThrough(root: ParentNode): void {
  const all = (see: string): Element[] => [...root.querySelectorAll(`[data-see="${see}"]`)];
  const beings = boxes(all("being"));
  const names = all("name");
  const nameBoxes = boxes(names);
  names.forEach((name, index) => {
    const box = nameBoxes[index];
    name.toggleAttribute(THROUGH, box !== undefined && seeThrough(box, beings));
  });
  for (const tip of all("tip")) {
    tip.toggleAttribute(
      THROUGH,
      seeThrough(tip.getBoundingClientRect(), [...beings, ...nameBoxes]),
    );
  }
}

/**
 * Tient à jour la transparence de ce qui est devant : au défilement (une fois par image au plus),
 * quand la coupe change de taille, et après chaque rendu de la coupe (le tic, le zoom, l'astuce).
 * Rien tant que la coupe est cachée : `root` ou `scroller` vaut alors `null`.
 */
export function useSeeThrough(root: HTMLElement | null, scroller: HTMLElement | null): void {
  useEffect(() => {
    if (root === null || scroller === null) return undefined;
    let asked = 0;
    const look = (): void => {
      asked = 0;
      lookThrough(root);
    };
    const soon = (): void => {
      if (asked === 0) asked = requestAnimationFrame(look);
    };
    scroller.addEventListener("scroll", soon, { passive: true });
    const observer = new ResizeObserver(soon);
    observer.observe(scroller);
    return () => {
      scroller.removeEventListener("scroll", soon);
      observer.disconnect();
      cancelAnimationFrame(asked);
    };
  }, [root, scroller]);
  // Après chaque rendu : ce qui bouge sans défilement (une cible, le zoom, l'astuce).
  useEffect(() => {
    if (root === null || scroller === null) return undefined;
    const asked = requestAnimationFrame(() => {
      lookThrough(root);
    });
    return () => {
      cancelAnimationFrame(asked);
    };
  });
}
