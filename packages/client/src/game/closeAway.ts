import { useEffect, useRef } from "react";
import type { RefObject } from "react";

/** Ce qu'il faut de la page et de la fenêtre pour y poser les écouteurs (le navigateur, ou un essai). */
export interface Surroundings {
  readonly page: Pick<Document, "addEventListener" | "removeEventListener">;
  readonly screen: Pick<Window, "addEventListener" | "removeEventListener">;
}

/**
 * Ferme un menu quand le doigt touche ailleurs que dessus, quand la page ou un élément qui défile
 * en elle (la coupe, à la molette) défile, ou quand la fenêtre change de taille. Le défilement
 * s'écoute sur la page, en capture : celui d'un élément intérieur ne remonte pas jusqu'à la
 * fenêtre. `inside` dit si le doigt est sur le menu. Rend de quoi retirer les écouteurs.
 */
export function closeAway(
  around: Surroundings,
  inside: (target: EventTarget | null) => boolean,
  close: () => void,
): () => void {
  const away = (event: PointerEvent): void => {
    if (!inside(event.target)) close();
  };
  around.page.addEventListener("pointerdown", away, true);
  around.page.addEventListener("scroll", close, { capture: true, passive: true });
  around.screen.addEventListener("resize", close);
  return () => {
    around.page.removeEventListener("pointerdown", away, true);
    around.page.removeEventListener("scroll", close, true);
    around.screen.removeEventListener("resize", close);
  };
}

/** Les mêmes écouteurs autour du menu que porte la référence (NucleusMenu). */
export function useCloseAway(menu: RefObject<HTMLElement | null>, onClose: () => void) {
  const latest = useRef(onClose);
  latest.current = onClose;
  useEffect(
    () =>
      closeAway(
        { page: document, screen: window },
        (target) => target instanceof Node && menu.current?.contains(target) === true,
        () => {
          latest.current();
        },
      ),
    [menu],
  );
}
