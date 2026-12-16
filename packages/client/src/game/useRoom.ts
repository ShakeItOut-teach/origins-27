/**
 * La place que prend un élément posé devant la page : sa hauteur mesurée, écrite dans une
 * variable CSS de la racine, pour que la page s'écarte d'autant (les compteurs épinglés,
 * ADR 0085). Elle suit l'élément quand il grandit : des compteurs qui passent à la ligne ne
 * cachent jamais le haut de la page.
 *
 * `shown` suit un élément qui paraît et disparaît : la mesure est reprise quand il change, et la
 * variable s'efface tant que l'élément n'est pas là.
 */
import { useLayoutEffect } from "react";

export function useRoom(
  element: { readonly current: HTMLElement | null },
  name: string,
  shown: string | null = null,
): void {
  useLayoutEffect(() => {
    const node = element.current;
    if (node === null) return;
    const root = document.documentElement;
    const write = () => {
      root.style.setProperty(name, `${String(node.offsetHeight)}px`);
    };
    write();
    const watch = new ResizeObserver(write);
    watch.observe(node);
    return () => {
      watch.disconnect();
      root.style.removeProperty(name);
    };
  }, [element, name, shown]);
}
