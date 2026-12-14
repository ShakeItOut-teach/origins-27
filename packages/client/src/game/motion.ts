/**
 * « Réduire les animations » (charte G-53, règle F-11) : le seul endroit du client qui lit ce
 * réglage du système. Les feuilles de style ont leurs propres blocs ; le code passe par ici.
 */

const QUERY = "(prefers-reduced-motion: reduce)";

/** Le joueur a-t-il demandé moins d'animations, en ce moment ? */
export function reducedMotion(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(QUERY).matches;
}

/** Prévient quand le réglage change en cours de partie. Rend la fonction qui arrête d'écouter. */
export function onReducedMotionChange(listener: (reduced: boolean) => void): () => void {
  if (typeof window.matchMedia !== "function") return () => undefined;
  const list = window.matchMedia(QUERY);
  const handle = (event: MediaQueryListEvent): void => {
    listener(event.matches);
  };
  list.addEventListener("change", handle);
  return () => {
    list.removeEventListener("change", handle);
  };
}

/** Ce dont une planche se souvient de son dernier dessin. */
export interface FrameClock {
  readonly still: boolean;
  /** L'heure à laquelle la planche s'est figée ; vivante, l'heure du dernier dessin. */
  readonly frozenAt: number;
  readonly drawnInputs: unknown;
  readonly drawnSize: string;
}

/** Une image de la boucle : l'heure, le réglage, ce que montre la planche et sa taille. */
export interface FrameMoment {
  readonly now: number;
  readonly still: boolean;
  readonly inputs: unknown;
  readonly size: string;
}

/**
 * Faut-il dessiner cette image, et à quelle heure ? Vivante, la planche dessine chaque image à
 * l'heure qu'il est. Immobile, elle se fige à l'instant où le réglage l'a demandé, et ne redessine
 * que si ce qu'elle montre ou sa taille changent : ni ralentie, ni « presque arrêtée ».
 */
export function planFrame(
  clock: FrameClock | null,
  moment: FrameMoment,
): { readonly clock: FrameClock; readonly draw: boolean; readonly time: number } {
  const { now, still, inputs, size } = moment;
  if (!still) {
    return {
      clock: { still, frozenAt: now, drawnInputs: inputs, drawnSize: size },
      draw: true,
      time: now,
    };
  }
  const wasStill = clock?.still === true;
  const frozenAt = wasStill ? clock.frozenAt : now;
  const draw = !wasStill || clock.drawnInputs !== inputs || clock.drawnSize !== size;
  return { clock: { still, frozenAt, drawnInputs: inputs, drawnSize: size }, draw, time: frozenAt };
}
