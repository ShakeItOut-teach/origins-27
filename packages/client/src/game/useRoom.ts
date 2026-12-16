/**
 * La place que prend un élément posé devant la page : sa hauteur mesurée, écrite dans une
 * variable CSS de la racine, pour que la page s'écarte d'autant (les compteurs épinglés,
 * ADR 0085 ; la rangée des rubriques, ADR 0130). Elle suit l'élément quand il grandit : des
 * compteurs qui passent à la ligne ne cachent jamais le haut de la page.
 *
 * `when` choisit les moments où la mesure s'écrit : ailleurs, la variable garde la dernière.
 */
import { useLayoutEffect } from "react";

/** L'océan dans la page : la barre des compteurs y change de forme (ui/Counters.css, ADR 0091). */
export const OCEAN = ".lens-world";

/** Ce qu'il faut d'un élément pour trouver sa page, et ce qu'elle contient. */
interface InPage {
  readonly closest: (selector: string) => {
    readonly querySelector: (selector: string) => unknown;
  } | null;
}

/**
 * Vrai si la barre des compteurs est sur le papier, et non devant l'océan, où elle change de
 * forme : la rangée des rubriques garde, devant l'océan, la place qu'elle a sur le papier
 * (ADR 0130). Sans `:has` : un navigateur qui ne le connaît pas lèverait une erreur (règle F-05).
 */
export function onPaper(bar: InPage): boolean {
  return (bar.closest(".page")?.querySelector(OCEAN) ?? null) === null;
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
