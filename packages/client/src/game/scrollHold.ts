import { useEffect, useRef } from "react";

/** Ce qu'il faut d'un nœud de la page pour y poser un écouteur (le navigateur, ou un essai). */
export interface Listened {
  addEventListener: (
    type: "touchmove",
    listener: (event: TouchEvent) => void,
    options: AddEventListenerOptions,
  ) => void;
  removeEventListener: (type: "touchmove", listener: (event: TouchEvent) => void) => void;
}

/**
 * Le doigt qui glisse un organite soulevé ne fait pas défiler la page ; avant, si. Le navigateur
 * ne l'accepte que d'un écouteur posé avant le doigt, et déclaré actif (`passive: false`). Rend de
 * quoi retirer l'écouteur.
 */
export function holdScroll(node: Listened, lifting: () => boolean): () => void {
  const hold = (event: TouchEvent): void => {
    if (lifting()) event.preventDefault();
  };
  node.addEventListener("touchmove", hold, { passive: false });
  return () => {
    node.removeEventListener("touchmove", hold);
  };
}

/** Le même écouteur, posé sur le bouton que porte la référence rendue (SlideOrganelle). */
export function useScrollHold(lifting: () => boolean) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (node === null) return;
    return holdScroll(node, lifting);
  }, [lifting]);
  return ref;
}
