/**
 * La place que prend un élément posé devant la page : sa hauteur mesurée, écrite dans une
 * variable CSS de la racine, pour que la page s'écarte d'autant (les compteurs épinglés,
 * ADR 0085 ; la rangée des rubriques, ADR 0130). Elle suit l'élément quand il grandit : des
 * compteurs qui passent à la ligne ne cachent jamais le haut de la page.
 *
 * `when` choisit les moments où la mesure s'écrit : ailleurs, la variable garde la dernière.
 */
import { useLayoutEffect } from "react";

/** La barre des compteurs telle qu'elle se dessine devant l'océan (ui/Counters.css, ADR 0091). */
export const OVER_OCEAN = ".page:has(.lens-world) .counters";

/**
 * Vrai si la barre des compteurs est sur le papier, et non devant l'océan, où elle change de
 * forme : la rangée des rubriques garde, devant l'océan, la place qu'elle a sur le papier
 * (ADR 0130).
 */
export function onPaper(bar: { readonly matches: (selector: string) => boolean }): boolean {
  return !bar.matches(OVER_OCEAN);
}

const always = (): boolean => true;

export function useRoom(
  element: { readonly current: HTMLElement | null },
  name: string,
  when: (node: HTMLElement) => boolean = always,
): void {
  useLayoutEffect(() => {
    const node = element.current;
    if (node === null) return;
    const root = document.documentElement;
    const write = () => {
      if (when(node)) root.style.setProperty(name, `${String(node.offsetHeight)}px`);
    };
    write();
    const watch = new ResizeObserver(write);
    watch.observe(node);
    return () => {
      watch.disconnect();
      root.style.removeProperty(name);
    };
  }, [element, name, when]);
}
