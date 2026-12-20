import { useEffect, useRef } from "react";
import type { RefObject } from "react";

/** Ce qu'il faut de la page et de la fenêtre pour y poser les écouteurs (le navigateur, ou un essai). */
export interface Surroundings {
  readonly page: Pick<Document, "addEventListener" | "removeEventListener">;
  readonly screen: Pick<Window, "addEventListener" | "removeEventListener">;
}

/**
 * Ferme un menu quand le doigt touche ailleurs que dessus, quand la page défile ou change de
 * taille. `inside` dit si le doigt est sur le menu. Rend de quoi retirer les écouteurs.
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
  around.screen.addEventListener("scroll", close, { passive: true });
  around.screen.addEventListener("resize", close);
  return () => {
    around.page.removeEventListener("pointerdown", away, true);
    around.screen.removeEventListener("scroll", close);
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
